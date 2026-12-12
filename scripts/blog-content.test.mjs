// Lints every blog post in content/blog against docs/blog-style.md, and checks
// the SQL the migration generator writes.
import { describe, it, expect } from 'vitest'
import { loadPosts, lintPost, knownPaths, parsePost, postSql, dollarQuote, publishTimes } from './blog-content.mjs'
import { FEATURE_PAGES, COMPARISONS } from '../src/lib/seoPages.js'

const posts = loadPosts()
const times = publishTimes(posts)
const paths = knownPaths({
  featureSlugs: FEATURE_PAGES.map((f) => f.slug),
  compareSlugs: COMPARISONS.map((c) => c.slug),
  blogSlugs: posts.map((p) => p.slug),
})

describe('blog posts in content/blog', () => {
  for (const post of posts) {
    it(`${post.slug} follows the blog style rules`, () => {
      expect(lintPost(post, paths, times)).toEqual([])
    })
  }
  it('slugs are unique', () => {
    expect(new Set(posts.map((p) => p.slug)).size).toBe(posts.length)
  })
})

const sample = (over = {}) => parsePost([
  '---',
  'title: "How to run a one-shot"',
  'excerpt: "A time budget for one evening."',
  'category: GM Tips',
  'author: Trisden',
  'published_at: 2026-12-22T14:00:00Z',
  '---',
  'Start with the [session prep guide](/features/session-prep). It isn’t long.',
].join('\n'), 'how-to-run-a-one-shot')

describe('the blog lint', () => {
  it('passes a clean post', () => {
    expect(lintPost(sample(), paths)).toEqual([])
  })
  it('catches prices, banned phrases, stale names, broken links and placeholders', () => {
    const p = { ...sample(), body: "Let's delve in. Switch to Session mode. Only $3.99! [YOUR STORY] isn''t [x](/features/nope)" }
    const problems = lintPost(p, paths).join('\n')
    expect(problems).toMatch(/price/)
    expect(problems).toMatch(/delve/)
    expect(problems).toMatch(/session mode/)
    expect(problems).toMatch(/YOUR STORY/)
    expect(problems).toMatch(/doubled apostrophe/)
    expect(problems).toMatch(/\/features\/nope/)
  })
  it('refuses a link to a post that goes live later', () => {
    const later = new Map([['secrets-and-clues', Date.parse('2027-01-12T14:00:00Z')]])
    const p = { ...sample(), body: 'See [this](/blog/secrets-and-clues).' }
    const all = new Set([...paths, '/blog/secrets-and-clues'])
    const now = Date.parse('2026-12-12T00:00:00Z')
    expect(lintPost(p, all, later, now).join()).toMatch(/isn't live until 2027-01-12/)
    expect(lintPost({ ...p, published_at: '2027-02-01T14:00:00Z' }, all, later, now)).toEqual([])
  })
  it('requires an internal link and a short excerpt', () => {
    const p = { ...sample(), body: 'No links here.', excerpt: 'x'.repeat(161) }
    const problems = lintPost(p, paths).join('\n')
    expect(problems).toMatch(/no internal link/)
    expect(problems).toMatch(/excerpt is 161/)
  })
})

describe('the migration SQL', () => {
  it('dollar-quotes text so apostrophes and dollar tags survive', () => {
    expect(dollarQuote("isn't")).toBe("$gmos$isn't$gmos$")
    expect(dollarQuote('has $gmos$ inside')).toBe('$gmos0$has $gmos$ inside$gmos0$')
  })
  it('upserts by slug and keeps the first publish date', () => {
    const sql = postSql(sample())
    expect(sql).toContain('on conflict (slug) do update set')
    expect(sql).toContain('published_at = coalesce(public.blog_posts.published_at, excluded.published_at)')
    expect(sql).toContain("$gmos$2026-12-22T14:00:00.000Z$gmos$::timestamptz")
    expect(sql).not.toContain("''")
  })
  it('stamps updated_at now only for rewrites', () => {
    expect(postSql({ ...sample(), updated: true })).toContain('updated_at = now();')
    expect(postSql(sample())).toContain('updated_at = excluded.updated_at;')
  })
})
