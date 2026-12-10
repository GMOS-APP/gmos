// Tiny, dependency-free error reporter for Sentry's envelope endpoint.
// A no-op unless VITE_SENTRY_DSN is set at build time. Sends only: exception
// type/value/stack frames, release, environment and the URL path (no query,
// no hash, no user, no request bodies). Deduped and capped per page load.

export const MAX_EVENTS_PER_PAGE = 10;

// Written as literal `import.meta.env.X` so Vite inlines them at build time.

/** Parse `https://<key>@<host>[/prefix]/<project>` into the envelope URL. */
export function parseDsn(dsn) {
  if (!dsn || typeof dsn !== 'string') return null;
  let u;
  try { u = new URL(dsn.trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const key = u.username;
  const parts = u.pathname.split('/').filter(Boolean);
  const project = parts.pop();
  if (!key || !project || !/^\d+$/.test(project)) return null;
  const prefix = parts.length ? `/${parts.join('/')}` : '';
  return {
    key,
    project,
    host: u.host,
    envelopeUrl: `${u.protocol}//${u.host}${prefix}/api/${project}/envelope/?sentry_key=${encodeURIComponent(key)}&sentry_version=7`,
  };
}

/** Remove query/hash from a URL or path; never leaks tokens in the query. */
export function stripQuery(url) {
  if (!url) return '';
  return String(url).replace(/[?#].*$/, '');
}

// Messages occasionally embed emails or long opaque tokens; drop them.
export function scrub(text) {
  return String(text ?? '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\b(?:eyJ[\w-]+\.[\w-]+\.[\w-]+|[A-Za-z0-9_-]{32,})\b/g, '[token]')
    .slice(0, 500);
}

/** Parse a V8 / Firefox / Safari stack string into Sentry frames (oldest first). */
export function parseStack(stack) {
  if (!stack || typeof stack !== 'string') return [];
  const frames = [];
  for (const raw of stack.split('\n')) {
    const line = raw.trim();
    let m = line.match(/^at (?:(.*?) \()?(.*?):(\d+):(\d+)\)?$/);
    if (!m) {
      const f = line.match(/^(.*?)@(.*?):(\d+):(\d+)$/);
      if (f) m = f;
    }
    if (!m) continue;
    frames.push({
      function: m[1] || '?',
      filename: stripQuery(m[2]),
      lineno: Number(m[3]),
      colno: Number(m[4]),
    });
  }
  return frames.reverse();
}

function randomId() {
  const c = typeof crypto !== 'undefined' ? crypto : null;
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, '');
  let s = '';
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

/** Build the Sentry event object for an error-ish value. */
export function buildEvent(error, ctx = {}) {
  const isErr = error && typeof error === 'object' && ('message' in error || 'stack' in error);
  const type = isErr ? String(error.name || 'Error') : 'Error';
  const value = scrub(isErr ? error.message : error);
  const frames = isErr ? parseStack(error.stack) : [];
  return {
    event_id: randomId(),
    timestamp: Date.now() / 1000,
    platform: 'javascript',
    level: 'error',
    release: ctx.release || undefined,
    environment: ctx.environment || undefined,
    request: ctx.url ? { url: stripQuery(ctx.url) } : undefined,
    tags: ctx.type ? { source: String(ctx.type) } : undefined,
    exception: {
      values: [{ type, value, stacktrace: frames.length ? { frames } : undefined }],
    },
  };
}

/** Build the envelope body (three newline-separated JSON lines). */
export function buildEnvelope(event, dsn) {
  const header = { event_id: event.event_id, sent_at: new Date().toISOString(), dsn };
  return [JSON.stringify(header), JSON.stringify({ type: 'event' }), JSON.stringify(event)].join('\n');
}

let sent = 0;
const seen = new Set();

/** Test helper. */
export function _resetForTests() { sent = 0; seen.clear(); }

/** Send an error to Sentry. Never throws; returns true if a request was made. */
export function captureError(error, info = {}, opts = {}) {
  try {
    // @ts-ignore - ImportMeta.env comes from Vite's client types
    const dsn = opts.dsn ?? import.meta.env.VITE_SENTRY_DSN;
    const parsed = parseDsn(dsn);
    if (!parsed) return false;
    if (sent >= MAX_EVENTS_PER_PAGE) return false;
    const url = opts.url ?? (typeof location !== 'undefined' ? location.origin + location.pathname : '');
    const event = buildEvent(error, {
      // @ts-ignore - ImportMeta.env comes from Vite's client types
      release: opts.release ?? import.meta.env.VITE_APP_VERSION,
      // @ts-ignore - ImportMeta.env comes from Vite's client types
      environment: opts.environment ?? import.meta.env.MODE,
      url,
      type: info?.type || info?.scope,
    });
    const v = event.exception.values[0];
    const sig = `${v.type}|${v.value}|${v.stacktrace?.frames?.[v.stacktrace.frames.length - 1]?.lineno ?? ''}`;
    if (seen.has(sig)) return false;
    seen.add(sig);
    sent += 1;
    const send = opts.fetch ?? (typeof fetch === 'function' ? fetch : null);
    if (!send) return false;
    // text/plain keeps this a "simple" CORS request (no preflight).
    Promise.resolve(send(parsed.envelopeUrl, {
      method: 'POST',
      body: buildEnvelope(event, dsn),
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      keepalive: true,
      credentials: 'omit',
    })).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
