// Write a migration that upserts blog posts from content/blog/*.md.
//   node scripts/blog-migration.mjs <name> <slug> [<slug> …]
//   node scripts/blog-migration.mjs <name> --all
// <name> becomes part of the file name: supabase/migrations/<timestamp>_blog_<name>.sql.
// Lint first (npm test runs scripts/blog-content.test.mjs); this refuses posts with problems.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPosts, lintPost, knownPaths, migrationSql, ROOT } from './blog-content.mjs';
import { FEATURE_PAGES, COMPARISONS } from '../src/lib/seoPages.js';

const [name, ...slugs] = process.argv.slice(2);
if (!name || !/^[a-z0-9_]+$/.test(name) || slugs.length === 0) {
  console.error('Usage: node scripts/blog-migration.mjs <name_in_snake_case> <slug…|--all>');
  process.exit(1);
}

const all = loadPosts();
const picked = slugs[0] === '--all' ? all : slugs.map((s) => {
  const p = all.find((x) => x.slug === s);
  if (!p) { console.error(`No content/blog/${s}.md`); process.exit(1); }
  return p;
});

const paths = knownPaths({
  featureSlugs: FEATURE_PAGES.map((f) => f.slug),
  compareSlugs: COMPARISONS.map((c) => c.slug),
  blogSlugs: all.map((p) => p.slug),
});
let bad = 0;
for (const p of picked) {
  const problems = lintPost(p, paths);
  if (problems.length) { bad += 1; console.error(`${p.slug}:\n  - ${problems.join('\n  - ')}`); }
}
if (bad) process.exit(1);

const d = new Date();
const pad = (n) => String(n).padStart(2, '0');
const ts = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;
const file = resolve(ROOT, 'supabase', 'migrations', `${ts}_blog_${name}.sql`);
writeFileSync(file, migrationSql(picked, `${picked.length} post${picked.length === 1 ? '' : 's'}: ${name}`));
console.log(`Wrote ${file} (${picked.length} posts)`);
