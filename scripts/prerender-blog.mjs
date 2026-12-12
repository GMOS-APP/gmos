// Build-time prerender for blog SEO. After `vite build`, this reads the built
// dist/index.html and writes a static dist/blog/<slug>/index.html per published
// post with per-post <title>, meta description, Open Graph/Twitter tags, and
// JSON-LD baked into the HTML — so non-JS social scrapers (X, Facebook, Slack,
// Discord, LinkedIn) get correct link previews. The SPA still hydrates normally.
//
// Resilient by design: any failure logs a warning and exits 0, leaving the SPA
// (served via the catch-all rewrite) untouched. Missing files simply fall back
// to the client-rendered page, exactly as before.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { SITE, DEFAULT_OG_IMAGE as DEFAULT_IMAGE, BLOG_INDEX, BLOG_LD } from '../src/lib/seoPages.js';
import { citesLazyGM, LAZY_GM_SOURCE, articleAuthorLd, modifiedAt, updatedAt } from '../src/lib/blog.js';
import {
  e, setMeta, injectJsonLd, injectBody, renderMeta, page, crumbs, linkList, lazyGmNoticeHtml,
} from './prerender-shared.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = resolve(ROOT, 'dist');
const INDEX = resolve(DIST, 'index.html');

const clean = (v) => (v || '').replace(/\s+/g, '');
const SUPABASE_URL = clean(process.env.VITE_SUPABASE_URL) || 'https://suofaewpbrzbixplwzvs.supabase.co';
const ANON_KEY = clean(process.env.VITE_SUPABASE_ANON_KEY) ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN1b2ZhZXdwYnJ6Yml4cGx3enZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxODg0MzUsImV4cCI6MjA4ODc2NDQzNX0.ziB-ol7U-RCbTFti38CnAbLYRBneucoFRtxO1flHKSo';

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '');

/** Markdown to HTML with the same renderer the blog page uses (react-markdown + GFM). */
export const markdownHtml = (md) => renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm] }, md || ''));

export function postBody(post) {
  const upd = updatedAt(post);
  const byline = [post.author && `By ${post.author}`, fmtDate(post.published_at), upd && `Updated ${fmtDate(upd)}`].filter(Boolean).join(' · ');
  return page(
    crumbs([{ label: 'Field notes', to: '/blog' }, ...(post.category ? [{ label: post.category }] : [])])
    + `<article><h1>${e(post.title)}</h1>${post.excerpt ? `<p>${e(post.excerpt)}</p>` : ''}${byline ? `<p>${e(byline)}</p>` : ''}`
    + `${markdownHtml(post.body)}`
    + (citesLazyGM(post) ? `<aside aria-label="Source"><p>${e(LAZY_GM_SOURCE)}</p>${lazyGmNoticeHtml()}</aside>` : '')
    + '</article>',
  );
}

export function blogIndexBody(posts) {
  return page(
    `<h1>Field notes</h1><p>${e(BLOG_INDEX.description)}</p>`
    + (posts.length ? linkList(posts.map((p) => ({ to: `/blog/${p.slug}`, title: p.title, detail: p.excerpt || '' }))) : ''),
  );
}

function renderPost(baseHtml, post) {
  const url = `${SITE}/blog/${post.slug}`;
  const img = post.cover_image || DEFAULT_IMAGE;
  const title = `${post.title} — GM/OS`;
  const desc = post.excerpt || '';
  let html = renderMeta(baseHtml, {
    title, description: desc, path: `/blog/${post.slug}`, image: img, imageAlt: post.title, type: 'article',
  });
  html = setMeta(html, 'property', 'article:published_time', post.published_at);
  html = setMeta(html, 'property', 'article:author', post.author || 'Trisden');
  if (updatedAt(post)) html = setMeta(html, 'property', 'article:modified_time', updatedAt(post));
  html = injectJsonLd(html, [
    {
      '@context': 'https://schema.org', '@type': 'Article',
      headline: post.title, description: desc || undefined,
      image: post.cover_image ? [post.cover_image] : undefined,
      datePublished: post.published_at, dateModified: modifiedAt(post),
      author: articleAuthorLd(post.author),
      publisher: { '@type': 'Organization', name: 'GM/OS', logo: { '@type': 'ImageObject', url: DEFAULT_IMAGE } },
      articleSection: post.category || undefined,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Blog', item: `${SITE}/blog` },
        { '@type': 'ListItem', position: 2, name: post.title, item: url },
      ],
    },
  ]);
  return injectBody(html, postBody(post));
}

function renderIndex(baseHtml, posts) {
  const html = renderMeta(baseHtml, { title: BLOG_INDEX.title, description: BLOG_INDEX.description, path: BLOG_INDEX.path });
  return injectBody(injectJsonLd(html, BLOG_LD), blogIndexBody(posts));
}

async function main() {
  if (!existsSync(INDEX)) {
    console.warn('[prerender-blog] dist/index.html not found — skipping.');
    return;
  }
  const baseHtml = await readFile(INDEX, 'utf8');

  let posts = [];
  try {
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/blog_posts?select=slug,title,excerpt,body,cover_image,category,author,published_at,updated_at&published=eq.true&order=published_at.desc`,
      { headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` } },
    );
    if (r.ok) posts = await r.json();
    else console.warn(`[prerender-blog] post fetch returned ${r.status} — skipping posts.`);
  } catch (e) {
    console.warn(`[prerender-blog] post fetch failed (${e.message}) — skipping posts.`);
  }

  // Blog index.
  try {
    await mkdir(resolve(DIST, 'blog'), { recursive: true });
    await writeFile(resolve(DIST, 'blog', 'index.html'), renderIndex(baseHtml, posts));
  } catch (e) {
    console.warn(`[prerender-blog] index write failed: ${e.message}`);
  }

  let written = 0;
  for (const post of posts) {
    if (!post?.slug) continue;
    try {
      const dir = resolve(DIST, 'blog', post.slug);
      await mkdir(dir, { recursive: true });
      await writeFile(resolve(dir, 'index.html'), renderPost(baseHtml, post));
      written += 1;
    } catch (e) {
      console.warn(`[prerender-blog] failed for ${post.slug}: ${e.message}`);
    }
  }
  console.log(`[prerender-blog] wrote ${written} post page(s) + blog index.`);
}

// Run only when executed directly (the tests import the body builders).
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((e) => {
    // Never fail the build over SEO prerendering.
    console.warn(`[prerender-blog] unexpected error: ${e.message}`);
  });
}
