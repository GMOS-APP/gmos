// "Field notes" presentation for the public blog: series codes, part numbers,
// short titles and the typographic cover each post gets. Pure — fed the rows
// from blog_posts (slug, title, category, published_at, …).

const time = (p) => new Date(p.published_at).getTime();
const byDateAsc = (a, b) => time(a) - time(b);
const byDateDesc = (a, b) => time(b) - time(a);

const pad2 = (n) => String(n).padStart(2, '0');

/** "Running the Game, Part 2: Building …" → 2; null when the title has no part. */
export function titlePart(title) {
  const m = /\bPart\s+(\d+)\b/i.exec(title || '');
  return m ? Number(m[1]) : null;
}

/**
 * The title without its series prefix: "Running the Game, Part 2: Building the
 * World Skeleton" → "Building the World Skeleton"; "Feature Spotlight: The
 * Player View" → "The Player View". Leaves other titles alone.
 */
export function shortTitle(title, series) {
  const t = (title || '').trim();
  const partPrefix = /^.+?,\s*Part\s+\d+\s*:\s*/i;
  if (partPrefix.test(t)) return t.replace(partPrefix, '');
  if (series && t.toLowerCase().startsWith(`${series.toLowerCase()}:`)) {
    return t.slice(series.length + 1).trim();
  }
  return t;
}

/**
 * Decorate posts with field-note metadata and group them into series.
 *
 * Series codes are assigned by each category's first publish date, oldest
 * first, so a code never changes when newer posts or series are added.
 * Parts come from "Part N" in the title when present, otherwise publish order.
 *
 * @param {Array<{slug:string,title:string,category?:string|null,published_at:string}>} posts
 * @returns {{ notes: Array<object>, series: Array<object> }} notes newest first
 */
export function buildFieldNotes(posts) {
  const rows = (posts || []).filter(Boolean);
  const groups = new Map();
  for (const p of [...rows].sort(byDateAsc)) {
    const key = p.category || 'Field notes';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }

  const series = [];
  const meta = new Map();
  let n = 0;
  for (const [name, list] of groups) {
    n += 1;
    const code = `FN-${pad2(n)}`;
    const partsByTitle = list.map((p) => titlePart(p.title));
    const usesTitleParts = partsByTitle.every((x) => x != null);
    const ordered = usesTitleParts
      ? [...list].sort((a, b) => titlePart(a.title) - titlePart(b.title))
      : list;
    ordered.forEach((p, i) => {
      const part = usesTitleParts ? titlePart(p.title) : i + 1;
      meta.set(p.slug, {
        series: name,
        seriesCode: code,
        part,
        parts: list.length,
        code: `${code}.${part}`,
        short: shortTitle(p.title, name),
      });
    });
    series.push({ name, code, count: list.length, first: ordered[0], posts: ordered });
  }

  const notes = [...rows].sort(byDateDesc).map((p) => ({ ...p, fn: meta.get(p.slug) }));
  return { notes, series };
}

/**
 * Which typographic cover a post gets. Deterministic, so a post keeps its
 * cover: the first part of a series is the accent cover, later parts alternate
 * between a big part number and an ink cover.
 */
export function coverStyle(fn) {
  if (!fn) return 'accent';
  if (fn.parts > 1 && fn.part === 1) return 'accent';
  if (fn.parts === 1) return 'ink';
  return fn.part % 2 === 0 ? 'number' : 'ink';
}

/** "2026-06-26" from an ISO timestamp (index tables). */
export const isoDay = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

/** "Jun 26, 2026". */
export const shortDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
