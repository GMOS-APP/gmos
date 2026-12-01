// Pure helpers behind the admin "is this signup real?" insights: email
// normalization, user-agent summaries, per-user risk flags and the signup trend.
// No React, no network — everything here is unit-tested in signupInsights.test.js.

const DAY = 86400000;

// Common throwaway/disposable inbox providers. Not exhaustive — a hit is a strong
// signal, a miss proves nothing.
export const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com', '10minutemail.net', '20minutemail.com', 'anonaddy.me', 'burnermail.io',
  'discard.email', 'dispostable.com', 'emailondeck.com', 'fakeinbox.com', 'fakemail.net',
  'getairmail.com', 'getnada.com', 'guerrillamail.com', 'guerrillamail.info', 'guerrillamail.net',
  'guerrillamail.org', 'guerrillamailblock.com', 'harakirimail.com', 'inboxkitten.com', 'mailcatch.com',
  'maildrop.cc', 'mailinator.com', 'mailinator.net', 'mailnesia.com', 'mailpoof.com', 'mintemail.com',
  'mohmal.com', 'moakt.com', 'mytemp.email', 'nada.email', 'sharklasers.com', 'spam4.me',
  'spamgourmet.com', 'temp-mail.io', 'temp-mail.org', 'tempail.com', 'tempmail.com', 'tempmail.dev',
  'tempmail.net', 'tempmailo.com', 'tempr.email', 'throwawaymail.com', 'trashmail.com', 'trashmail.de',
  'yopmail.com', 'yopmail.fr', 'yopmail.net',
]);

export function emailDomain(email) {
  const at = String(email || '').lastIndexOf('@');
  return at < 0 ? '' : String(email).slice(at + 1).trim().toLowerCase();
}

// Canonical mailbox, so aliases of one inbox compare equal: drops any +tag,
// and for Gmail also the dots and the googlemail.com alias.
export function normalizeEmail(email) {
  const s = String(email || '').trim().toLowerCase();
  const at = s.lastIndexOf('@');
  if (at < 0) return s;
  let local = s.slice(0, at).split('+')[0];
  let domain = s.slice(at + 1);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return `${local}@${domain}`;
}

const BOT_UA = /headless|phantomjs|puppeteer|playwright|selenium|webdriver|python-requests|python-urllib|aiohttp|curl\/|wget\/|go-http-client|okhttp|node-fetch|axios\/|httpclient|\bbot\b|crawler|spider/i;

// A short "Chrome · Windows" summary of a user agent, plus whether it looks automated.
export function parseUserAgent(ua) {
  const s = String(ua || '');
  if (!s) return { browser: null, os: null, label: null, isBot: false };
  const isBot = BOT_UA.test(s);
  let browser = 'Other';
  if (/HeadlessChrome/i.test(s)) browser = 'Headless Chrome';
  else if (/Edg\//.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(s)) browser = 'Opera';
  else if (/SamsungBrowser/.test(s)) browser = 'Samsung Internet';
  else if (/Firefox\/|FxiOS/.test(s)) browser = 'Firefox';
  else if (/Chrome\/|CriOS/.test(s)) browser = 'Chrome';
  else if (/Safari\//.test(s)) browser = 'Safari';
  else if (isBot) browser = 'Script';
  let os = null;
  if (/Windows/.test(s)) os = 'Windows';
  else if (/iPhone|iPad|iPod/.test(s)) os = 'iOS';
  else if (/Android/.test(s)) os = 'Android';
  else if (/Mac OS X|Macintosh/.test(s)) os = 'macOS';
  else if (/CrOS/.test(s)) os = 'ChromeOS';
  else if (/Linux/.test(s)) os = 'Linux';
  return { browser, os, label: os ? `${browser} · ${os}` : browser, isBot };
}

// Two-letter country code → flag emoji ("US" → 🇺🇸). Empty for anything else.
export function countryFlag(code) {
  const c = String(code || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return '';
  return String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

/**
 * Fills in fields an older admin-api (deployed separately from the frontend)
 * doesn't send, so the page renders instead of showing "undefined".
 * @param {object} u a row from admin-api `users`
 */
export function normalizeAdminUser(u) {
  const hasInsights = u.insights === true;
  return {
    ...u,
    campaigns: u.campaigns ?? 0,
    entities: u.entities ?? 0,
    sessions: u.sessions ?? 0,
    own_campaigns: u.own_campaigns ?? u.campaigns ?? 0,
    own_entities: u.own_entities ?? u.entities ?? 0,
    own_sessions: u.own_sessions ?? u.sessions ?? 0,
    login_count: hasInsights ? u.login_count ?? 0 : null,
    active_days: hasInsights ? u.active_days ?? 0 : null,
    last_active_at: u.last_active_at || u.last_sign_in_at || null,
    insights: hasInsights,
  };
}

/**
 * Which of a poll's signups haven't been announced yet, and the updated list of
 * announced ids (newest first, capped). Guards against re-alerting the same
 * account even if the time marker ever matches it again.
 * @param {Array<{ id: string }>} signups newest first
 * @param {Array<string>} alertedIds
 * @param {number} [cap]
 */
export function freshSignups(signups, alertedIds, cap = 100) {
  const seen = new Set(alertedIds || []);
  const fresh = (signups || []).filter((s) => s && s.id && !seen.has(s.id));
  const ids = [...fresh.map((s) => s.id), ...(alertedIds || [])].slice(0, cap);
  return { fresh, ids };
}

/**
 * Whether sign-in counts mean anything. They come from Supabase's auth audit
 * log, which a project may not store in the database; then every count is 0,
 * and showing "0 sign-ins" for everyone would be misleading.
 * @param {Array<{ login_count?: number|null }>} users
 */
export function signInsRecorded(users) {
  return (users || []).some((u) => (u.login_count || 0) > 0);
}

/** True if the user made anything of their own (outside the auto-created demo). */
export function isActivated(u) {
  return (u.own_campaigns || 0) + (u.own_entities || 0) + (u.own_sessions || 0) > 0;
}

export const STATUS_META = {
  real: { label: 'Looks real', description: 'No warning signs, and they have used the app.' },
  new: { label: 'New', description: 'Signed up in the last 3 days and hasn’t built anything yet.' },
  inactive: { label: 'Inactive', description: 'Never came back after signing up. Not necessarily fake.' },
  review: { label: 'Review', description: 'Has at least one strong warning sign. Take a closer look.' },
};

const BURST_WINDOW_MS = 15 * 60 * 1000;
const BURST_SIZE = 3;

/**
 * Risk flags and an overall status for each user. Judged across the whole list,
 * because some signals (shared IP, Gmail aliases, signup bursts) only show up
 * when accounts are compared with each other.
 * @param {Array<object>} users rows from admin-api `users`
 * @param {{ now?: number }} [opts]
 * @returns {Map<string, { status: 'real'|'new'|'inactive'|'review', flags: Array<{ key: string, label: string, severity: 'high'|'low' }> }>}
 */
export function assessUsers(users, { now = Date.now() } = {}) {
  const byMailbox = new Map();
  const byIp = new Map();
  for (const u of users) {
    const mb = normalizeEmail(u.email);
    if (mb) byMailbox.set(mb, (byMailbox.get(mb) || 0) + 1);
    if (u.signup_ip) byIp.set(u.signup_ip, (byIp.get(u.signup_ip) || 0) + 1);
  }
  const times = users.map((u) => Date.parse(u.created_at)).filter(Number.isFinite).sort((a, b) => a - b);
  const burstSize = (t) => {
    let n = 0;
    for (const x of times) if (Math.abs(x - t) <= BURST_WINDOW_MS) n += 1;
    return n;
  };

  const out = new Map();
  for (const u of users) {
    const flags = [];
    const add = (key, label, severity) => flags.push({ key, label, severity });
    const created = Date.parse(u.created_at);
    const ageDays = Number.isFinite(created) ? (now - created) / DAY : 0;

    if (!u.is_admin) {
      if (DISPOSABLE_DOMAINS.has(emailDomain(u.email))) add('disposable', 'Throwaway email domain', 'high');
      if ((byMailbox.get(normalizeEmail(u.email)) || 0) > 1) add('alias', 'Same inbox as another account (alias)', 'high');
      const ipCount = u.signup_ip ? byIp.get(u.signup_ip) || 0 : 0;
      if (ipCount >= 3) add('ip-cluster', `${ipCount} accounts from the same IP`, 'high');
      else if (ipCount === 2) add('ip-shared', 'Shares an IP with 1 other account', 'low');
      if (parseUserAgent(u.signup_user_agent).isBot) add('bot-ua', 'Automated browser / script', 'high');
      if (u.provider === 'email' && !u.email_confirmed_at) add('unconfirmed', 'Email never confirmed', 'low');
      if (Number.isFinite(created) && burstSize(created) >= BURST_SIZE) add('burst', `Part of a signup burst (${BURST_SIZE}+ within 15 min)`, 'low');
      const neverReturned = u.active_days != null && u.active_days <= 1;
      if (ageDays >= 3 && !isActivated(u) && neverReturned) add('dormant', 'Never came back after day 1', 'low');
    }

    let status = 'real';
    if (flags.some((f) => f.severity === 'high')) status = 'review';
    else if (flags.some((f) => f.key === 'dormant')) status = 'inactive';
    else if (!u.is_admin && ageDays < 3 && !isActivated(u)) status = 'new';
    out.set(u.id, { status, flags });
  }
  return out;
}

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Signups per local day for the last `days` days (oldest first), split into
 * activated (made something of their own) and not.
 * @param {Array<object>} users
 * @param {{ days?: number, now?: number }} [opts]
 */
export function buildSignupTrend(users, { days = 30, now = Date.now() } = {}) {
  const buckets = [];
  const index = new Map();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = dayKey(d.getTime());
    const b = {
      date: key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      activated: 0,
      notActivated: 0,
      signups: 0,
    };
    index.set(key, b);
    buckets.push(b);
  }
  for (const u of users) {
    const t = Date.parse(u.created_at);
    if (!Number.isFinite(t)) continue;
    const b = index.get(dayKey(t));
    if (!b) continue;
    b.signups += 1;
    if (isActivated(u)) b.activated += 1; else b.notActivated += 1;
  }
  return buckets;
}

/**
 * Headline numbers for a window: signups, how many activated, and the rate (0–1, or null).
 * @param {Array<object>} users
 * @param {{ days: number, now?: number }} opts
 */
export function summarizeSignups(users, { days, now = Date.now() }) {
  const from = now - days * DAY;
  const recent = users.filter((u) => {
    const t = Date.parse(u.created_at);
    return Number.isFinite(t) && t >= from && t <= now;
  });
  const activated = recent.filter(isActivated).length;
  return { signups: recent.length, activated, rate: recent.length ? activated / recent.length : null };
}
