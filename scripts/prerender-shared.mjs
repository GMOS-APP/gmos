// Shared helpers for the build-time prerender scripts (prerender-blog.mjs and
// prerender-marketing.mjs). After `vite build` they write one static HTML file
// per public route: the <head> tags (title, description, canonical, Open Graph,
// Twitter, JSON-LD) and the page's visible text inside #root. React's createRoot
// replaces that text when the app loads, so it is there for crawlers and link
// previews that don't run JS, and for visitors until the app has started.
//
// Everything here works on strings (no DOM, no JSX) so it runs in plain Node.
import { SITE, DEFAULT_OG_IMAGE, DEFAULT_OG_ALT } from '../src/lib/seoPages.js';

export const escAttr = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const escText = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Replace a meta tag's content by name/property, or add it before </head>. */
export function setMeta(html, attr, key, value) {
  if (value == null || value === '') return html;
  const re = new RegExp(`(<meta ${attr}="${reEsc(key)}"[^>]*content=")[^"]*(")`);
  if (re.test(html)) return html.replace(re, `$1${escAttr(value).replace(/\$/g, '$$$$')}$2`);
  return html.replace('</head>', `    <meta ${attr}="${key}" content="${escAttr(value)}" />\n  </head>`);
}
/** Remove every <meta> tag with this name/property (used for the neutral shells). */
export function removeMeta(html, attr, key) {
  return html.replace(new RegExp(`\\s*<meta ${attr}="${reEsc(key)}"[^>]*>`, 'g'), '');
}
export function setLink(html, rel, href) {
  const re = new RegExp(`(<link rel="${rel}"[^>]*href=")[^"]*(")`);
  if (re.test(html)) return html.replace(re, `$1${escAttr(href)}$2`);
  return html.replace('</head>', `    <link rel="${rel}" href="${escAttr(href)}" />\n  </head>`);
}
export function removeLink(html, rel) {
  return html.replace(new RegExp(`\\s*<link rel="${rel}"[^>]*>`, 'g'), '');
}
export function setTitle(html, title) {
  return html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escText(title)}</title>`);
}
export function injectJsonLd(html, obj) {
  const json = JSON.stringify(obj).replace(/</g, '\\u003c');
  return html.replace('</head>', () => `    <script id="seo-jsonld" type="application/ld+json">${json}</script>\n  </head>`);
}

/** Bake the common head tags for one page. `type` is the og:type. */
export function renderMeta(baseHtml, { title, description, path, image = DEFAULT_OG_IMAGE, imageAlt, type = 'website' }) {
  const url = SITE + path;
  const alt = imageAlt || (image === DEFAULT_OG_IMAGE ? DEFAULT_OG_ALT : title);
  let html = setTitle(baseHtml, title);
  html = setMeta(html, 'name', 'description', description);
  html = setLink(html, 'canonical', url);
  html = setMeta(html, 'property', 'og:type', type);
  html = setMeta(html, 'property', 'og:site_name', 'GM/OS');
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:image', image);
  html = setMeta(html, 'property', 'og:image:alt', alt);
  html = setMeta(html, 'name', 'twitter:title', title);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'name', 'twitter:image', image);
  html = setMeta(html, 'name', 'twitter:image:alt', alt);
  return html;
}

/**
 * The SPA catch-all (vercel.json sends every URL with no file of its own here).
 * It must not carry the homepage's canonical, title or product schema, or every
 * unknown URL would claim to be the homepage. `noindex` is on for unknown URLs;
 * the `/blog/<slug>` fallback (a post published after the last deploy) leaves it
 * off and lets the app set the real tags once the post loads.
 */
export function neutralShell(baseHtml, { noindex, title = 'GM/OS' }) {
  let html = setTitle(baseHtml, title);
  html = removeLink(html, 'canonical');
  for (const [attr, key] of [
    ['name', 'description'], ['name', 'keywords'],
    ['property', 'og:url'], ['property', 'og:title'], ['property', 'og:description'],
    ['name', 'twitter:title'], ['name', 'twitter:description'],
  ]) html = removeMeta(html, attr, key);
  html = html.replace(/\s*<script id="seo-jsonld"[\s\S]*?<\/script>/g, '');
  if (noindex) html = html.replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>');
  return html;
}

/** Put the static page text inside #root. */
export function injectBody(html, bodyHtml) {
  const re = /<div id="root"><\/div>/;
  if (!re.test(html)) throw new Error('index.html has no empty #root to fill');
  return html.replace(re, () => `<div id="root">${bodyHtml}</div>`);
}

// --- Body markup -----------------------------------------------------------
// Plain semantic HTML with the same text the React pages render from the same
// data. No class names: the page's CSS isn't loaded yet when this paints.

export const e = escText;

const SITE_NAV = [
  ['/features', 'Features'], ['/compare', 'Compare'], ['/pricing', 'Pricing'], ['/blog', 'Field notes'],
  ['/Help', 'User manual'], ['/About', 'About'], ['/PrivacyPolicy', 'Privacy'], ['/Terms', 'Terms'],
];

/** Wrap page markup in <main> with a small link row, so crawlers see the site structure. */
export function page(inner) {
  const nav = SITE_NAV.map(([href, label]) => `<a href="${href}">${e(label)}</a>`).join(' · ');
  return `<header><p><a href="/">GM/OS</a></p><nav aria-label="Main">${nav}</nav></header><main>${inner}</main>`;
}

export const crumbs = (items) => `<nav aria-label="Breadcrumb">${items
  .map((c) => (c.to ? `<a href="${c.to}">${e(c.label)}</a>` : `<span>${e(c.label)}</span>`)).join(' / ')}</nav>`;

export const faqHtml = (items) => `<dl>${items.map(({ q, a }) => `<div><dt>${e(q)}</dt><dd>${e(a)}</dd></div>`).join('')}</dl>`;

export const specsHtml = (items) => `<ul>${items.map((b) => `<li><h3>${e(b.title)}</h3><p>${e(b.body)}</p></li>`).join('')}</ul>`;

export const linkList = (items) => `<ul>${items.map((it) => `<li><a href="${it.to}">${e(it.title)}</a>${it.detail ? ` <span>${e(it.detail)}</span>` : ''}</li>`).join('')}</ul>`;

export const tableHtml = (head, rows) => `<table><thead><tr>${head.map((h) => `<th scope="col">${e(h)}</th>`).join('')}</tr></thead><tbody>${rows
  .map((r) => `<tr>${r.map((c) => `<td>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

// The Lazy GM attribution, verbatim (mirrors <LazyGMNotice /> in
// src/components/legal/LazyGMAttribution.jsx; a unit test keeps the two equal).
export function lazyGmNoticeHtml() {
  const a = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${e(text)}</a>`;
  return `<p>This work includes material taken from the ${a('https://slyflourish.com/lazy_gm_resource_document.html', "Lazy GM's Resource Document")} by Michael E. Shea of ${a('https://slyflourish.com', 'SlyFlourish.com')}, available under a ${a('https://creativecommons.org/licenses/by/4.0/', 'Creative Commons Attribution 4.0 International License')}.</p>`;
}
