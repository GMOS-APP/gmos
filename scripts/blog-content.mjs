// Blog posts as code. Each post is content/blog/<slug>.md: a small frontmatter
// block (key: value lines between --- fences) and a Markdown body. This module
// reads them, lints them against docs/blog-style.md, and turns them into SQL for
// a migration (scripts/blog-migration.mjs). Tests: scripts/blog-content.test.mjs.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const BLOG_DIR = resolve(ROOT, 'content', 'blog');

const REQUIRED = ['title', 'excerpt', 'category', 'author', 'published_at'];
export const EXCERPT_MAX = 160;

/** Parse "---\nkey: value\n---\nbody". Values may be "JSON strings", true/false, or bare text. */
export function parsePost(text, slug = '') {
  const src = text.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(src);
  if (!m) throw new Error(`${slug || 'post'}: missing --- frontmatter ---`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i < 1) throw new Error(`${slug}: bad frontmatter line "${line}"`);
    const key = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if (v.startsWith('"')) v = JSON.parse(v);
    else if (v === 'true' || v === 'false') v = v === 'true';
    meta[key] = v;
  }
  return { slug, ...meta, body: m[2].trim() + '\n' };
}

/** Every post in content/blog, sorted by slug. */
export function loadPosts(dir = BLOG_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.md')).sort()
    .map((f) => parsePost(readFileSync(resolve(dir, f), 'utf8'), f.slice(0, -3)));
}

// Phrases readers in this niche spot as machine-written or filler (docs/blog-style.md).
export const BANNED_PHRASES = [
  'delve', 'tapestry', 'in the realm of', 'embark', 'elevate your', 'unleash', 'dive into', 'deep dive',
  'game-changer', 'game changer', 'seasoned dm', 'seasoned gm', 'whether you\'re a', 'in conclusion',
  'it\'s important to note', 'it is important to note', 'let\'s face it', 'look no further', 'buckle up',
  'without further ado', 'in today\'s', 'navigate the', 'testament to', 'treasure trove', 'level up your',
];
// Old names for things the app calls something else (see the capability notes in docs/blog-style.md).
export const STALE_TERMS = [
  ['session mode', 'the modes are Prep, Run and Debrief'],
  ['encounter builder', 'it is the Encounter type with an XP Budget Calculator'],
  ['every feature', 'say "every GM tool on one campaign"'],
  ['friend/foe', 'initiative rows are tinted by type (PC, NPC, creature)'],
  ['read-only view', 'players can edit the party inventory and notes'],
];

/** Internal link targets a post may use, from the site's own route data. */
export function knownPaths({ featureSlugs = [], compareSlugs = [], blogSlugs = [] } = {}) {
  return new Set([
    '/', '/features', '/compare', '/pricing', '/blog', '/Help', '/About', '/login',
    ...featureSlugs.map((s) => `/features/${s}`),
    ...compareSlugs.map((s) => `/compare/${s}`),
    ...blogSlugs.map((s) => `/blog/${s}`),
  ]);
}

const words = (s) => (s.match(/\S+/g) || []).length;

/** slug -> publish time (ms), for the scheduled-link check in lintPost. */
export const publishTimes = (posts) => new Map(posts.map((p) => [p.slug, Date.parse(p.published_at)]));

/**
 * Problems with one post; [] when it's fine. With `times` (publishTimes()),
 * a link to a post that goes live after this one (and after now) is an error:
 * it would be a dead link until that date.
 */
export function lintPost(post, paths, times, now = Date.now()) {
  const out = [];
  for (const k of REQUIRED) if (!post[k]) out.push(`missing ${k}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug)) out.push('slug must be lowercase-with-dashes');
  if (post.excerpt && post.excerpt.length > EXCERPT_MAX) out.push(`excerpt is ${post.excerpt.length} characters (max ${EXCERPT_MAX})`);
  if (post.published_at && !Number.isFinite(Date.parse(post.published_at))) out.push('published_at is not a date');

  const text = `${post.title}\n${post.excerpt}\n${post.body}`;
  const lower = text.toLowerCase();
  if (/\$\s?\d/.test(text)) out.push('quotes a price (no prices outside the price lists while GM/OS is in beta)');
  for (const p of BANNED_PHRASES) if (lower.includes(p)) out.push(`banned phrase "${p}"`);
  for (const [t, why] of STALE_TERMS) if (lower.includes(t)) out.push(`stale term "${t}": ${why}`);
  if (/\[YOUR STORY/i.test(text)) out.push('unfilled [YOUR STORY] placeholder');
  if (/''/.test(post.body)) out.push("doubled apostrophe ('')");
  if (/\p{Extended_Pictographic}/u.test(post.body)) out.push('emoji in the body');

  const n = words(post.body);
  const dashes = (post.body.match(/—/g) || []).length;
  if (dashes > Math.max(1, Math.ceil(n / 200))) out.push(`${dashes} em dashes in ${n} words (max one per ~200 words)`);

  const links = [...post.body.matchAll(/\]\((\/[^)\s#]*)(#[^)\s]*)?\)/g)].map((m) => m[1] || '/');
  if (links.length === 0) out.push('no internal link');
  for (const l of links) if (paths && !paths.has(l)) out.push(`internal link ${l} doesn't match a page`);
  const own = Date.parse(post.published_at);
  for (const l of links) {
    const at = times?.get(l.replace(/^\/blog\//, ''));
    if (l.startsWith('/blog/') && at > Math.max(own, now)) out.push(`links to ${l}, which isn't live until ${new Date(at).toISOString().slice(0, 10)}`);
  }
  return out;
}

// --- SQL -------------------------------------------------------------------

/** Dollar-quote a string with a tag that doesn't occur in it. */
export function dollarQuote(s) {
  let tag = 'gmos';
  for (let i = 0; s.includes(`$${tag}$`); i += 1) tag = `gmos${i}`;
  return `$${tag}$${s}$${tag}$`;
}

/**
 * One idempotent upsert. A post that already exists keeps its first publish
 * date (rewrites stay where they were in the archive); `updated: true` stamps
 * updated_at now, otherwise updated_at matches the publish date.
 */
export function postSql(post) {
  const q = (v) => (v == null || v === '' ? 'null' : dollarQuote(String(v)));
  const when = `${q(new Date(post.published_at).toISOString())}::timestamptz`;
  const updated = post.updated ? 'now()' : when;
  return [
    `-- ${post.slug}`,
    'insert into public.blog_posts (slug, title, excerpt, body, category, author, cover_image, published, published_at, updated_at)',
    `values (${q(post.slug)}, ${q(post.title)}, ${q(post.excerpt)}, ${q(post.body)}, ${q(post.category)}, ${q(post.author)}, ${q(post.cover_image)}, true, ${when}, ${updated})`,
    'on conflict (slug) do update set',
    '  title = excluded.title, excerpt = excluded.excerpt, body = excluded.body, category = excluded.category,',
    '  author = excluded.author, cover_image = coalesce(excluded.cover_image, public.blog_posts.cover_image), published = true,',
    '  published_at = coalesce(public.blog_posts.published_at, excluded.published_at),',
    `  updated_at = ${post.updated ? 'now()' : 'excluded.updated_at'};`,
  ].join('\n');
}

export function migrationSql(posts, note) {
  return [
    `-- Blog content (${note}). Generated by scripts/blog-migration.mjs from content/blog/*.md;`,
    '-- edit the Markdown and regenerate rather than editing this file.',
    '-- Posts with a future published_at stay hidden until then (see the blog_posts read policy).',
    '',
    ...posts.map(postSql).flatMap((s) => [s, '']),
  ].join('\n');
}
