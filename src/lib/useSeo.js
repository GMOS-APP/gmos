import { useEffect } from 'react';
import { DEFAULT_OG_IMAGE, DEFAULT_OG_ALT, SITE } from '@/lib/seoPages';

function meta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content == null) {
    // Nothing to say for this tag: don't leave a stale value from the shell.
    if (el && el.hasAttribute('data-seo')) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    el.setAttribute('data-seo', '');
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function link(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Keep crawlers out of a page: set <meta name="robots" content="noindex">, or
 * clear it again (a page that is fine to index removes the tag the SPA shell
 * ships for unknown URLs). Used by `useSeo({ noindex })` and the not-found page.
 */
export function setNoIndex(on) {
  let el = document.head.querySelector('meta[name="robots"]');
  if (on) {
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', 'robots');
      document.head.appendChild(el);
    }
    el.setAttribute('content', 'noindex');
  } else if (el) {
    el.remove();
  }
}

/** Mark the current view as not indexable while it is mounted (e.g. a 404). */
export function useNoIndex(on = true) {
  useEffect(() => {
    if (!on) return undefined;
    setNoIndex(true);
    return () => setNoIndex(false);
  }, [on]);
}

/**
 * @typedef {object} SeoOptions
 * @property {string} [title]
 * @property {string} [description]
 * @property {string} [path]
 * @property {string} [image]
 * @property {string} [imageAlt]
 * @property {string} [type]
 * @property {any} [jsonLd]
 * @property {string} [publishedTime]
 * @property {string} [author]
 * @property {boolean} [noindex]
 * @property {boolean} [enabled]
 */

/**
 * Per-page SEO: title, description, canonical, Open Graph, Twitter, and optional
 * JSON-LD. Google renders client JS so it picks these up; the same tags are baked
 * into each public page's HTML at build (scripts/prerender-*.mjs) for crawlers
 * and link previews that don't run JS, so keep the two in step.
 * @param {SeoOptions} [options]
 */
export function useSeo({ title, description, path, image, imageAlt, type = 'website', jsonLd, publishedTime, author, noindex = false, enabled = true } = {}) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : '';
  useEffect(() => {
    if (!enabled) return;
    const url = SITE + (path ?? window.location.pathname);
    const img = image || DEFAULT_OG_IMAGE;
    const alt = imageAlt || (image ? title : DEFAULT_OG_ALT);
    if (title) document.title = title;
    meta('name', 'description', description);
    link('canonical', url);
    meta('property', 'og:site_name', 'GM/OS');
    meta('property', 'og:title', title);
    meta('property', 'og:description', description);
    meta('property', 'og:url', url);
    meta('property', 'og:type', type);
    meta('property', 'og:image', img);
    meta('property', 'og:image:alt', alt);
    // Article-specific Open Graph (only meaningful for type=article).
    meta('property', 'article:published_time', type === 'article' ? publishedTime : null);
    meta('property', 'article:author', type === 'article' ? author : null);
    meta('name', 'twitter:card', 'summary_large_image');
    meta('name', 'twitter:title', title);
    meta('name', 'twitter:description', description);
    meta('name', 'twitter:image', img);
    meta('name', 'twitter:image:alt', alt);
    setNoIndex(noindex);

    let el = document.getElementById('seo-jsonld');
    if (ld) {
      if (!el) {
        const script = document.createElement('script');
        script.id = 'seo-jsonld';
        script.type = 'application/ld+json';
        el = script;
        document.head.appendChild(el);
      }
      el.textContent = ld;
    } else if (el) {
      el.remove();
    }
  }, [enabled, title, description, path, image, imageAlt, type, ld, noindex, publishedTime, author]);
}
