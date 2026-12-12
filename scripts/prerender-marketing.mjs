// Build-time prerender for the public marketing pages. After `vite build` this
// reads dist/index.html and writes a static dist/<route>/index.html per page:
// the baked <title>, meta description, canonical, Open Graph/Twitter tags and
// JSON-LD, and the page's visible text inside #root (heading, intro, tables,
// FAQ), all from the same data the React pages render (src/lib/seoPages.js,
// src/lib/plans.js). Crawlers and non-JS social scrapers get the real page; the
// app then takes over (createRoot replaces the static text).
//
// Pages written: the hubs, every comparison and feature page, /pricing, and the
// About / Help / Terms / PrivacyPolicy pages (head tags plus heading and
// description). The homepage is rewritten in place (dist/index.html).
//
// It also writes the two SPA catch-all shells that vercel.json rewrites unknown
// URLs to, so they no longer inherit the homepage's canonical and product
// schema: dist/_app.html (noindex) and dist/_post.html (blog-post fallback).
//
// Resilient by design: a failure on one page logs a warning and the rest
// continue, EXCEPT the catch-all shells, which the rewrite depends on: if they
// can't be written the build fails rather than shipping a site whose catch-all
// points at a missing file.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  SITE, COMPARISONS, FEATURE_PAGES, COMPARE_HUB, FEATURES_HUB, PRICING_PAGE, PRICING_COPY, PRICING_FAQ,
  STATIC_PAGES, HOME_PAGE, HOME_D20, HOME_FAQ, GENERIC_COMPARISON, PRICING_BLURB,
  comparisonFaq, featureFaq, featureLabel, featureImage, comparisonImage, ogAlt,
  faqLd, breadcrumbLd, homeJsonLd,
} from '../src/lib/seoPages.js';
import {
  e, renderMeta, injectJsonLd, injectBody, neutralShell, page, crumbs, faqHtml, specsHtml, linkList, tableHtml,
  lazyGmNoticeHtml,
} from './prerender-shared.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = resolve(ROOT, 'dist');
const INDEX = resolve(DIST, 'index.html');

async function writeFileIn(relPath, html) {
  const file = resolve(DIST, relPath);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}
const writePage = (relDir, html) => writeFileIn(`${relDir}/index.html`, html);

// --- Page bodies (the visible text of each React page) ----------------------

const section = (title, inner) => `<section><h2>${e(title)}</h2>${inner}</section>`;

export function featuresHubBody() {
  return page(
    crumbs([{ label: 'GM/OS', to: '/' }, { label: 'Features' }])
    + `<h1>${e(FEATURES_HUB.h1)}</h1><p>${e(FEATURES_HUB.lede)}</p>`
    + section('The tools', linkList(FEATURE_PAGES.map((f) => ({
      to: `/features/${f.slug}`, title: featureLabel(f), detail: f.bullets.map((b) => b.title).join(' · '),
    })))),
  );
}

export function compareHubBody() {
  return page(
    crumbs([{ label: 'GM/OS', to: '/' }, { label: 'Compare' }])
    + `<h1>${e(COMPARE_HUB.h1)}</h1><p>${e(COMPARE_HUB.lede)}</p>`
    + section('Against the usual stack', `<p>${e(COMPARE_HUB.genericIntro)}</p>${tableHtml(
      ['Spec', 'GM/OS', GENERIC_COMPARISON.competitorLabel], GENERIC_COMPARISON.rows.map((r) => [r.feature, r.gmos, r.others]),
    )}`)
    + section('One tool at a time', linkList(COMPARISONS.map((c) => ({
      to: `/compare/${c.slug}`, title: `GM/OS vs ${c.competitor}`, detail: `The ${c.competitor} alternative built for the table.`,
    })))),
  );
}

export function comparisonBody(c) {
  const list = (items) => `<ul>${items.map((w) => `<li>${e(w)}</li>`).join('')}</ul>`;
  return page(
    crumbs([{ label: 'Compare', to: '/compare' }, { label: `${c.competitor} alternative` }])
    + `<h1>${e(c.h1)}</h1><p>${e(c.intro)}</p>`
    + section('At a glance', tableHtml(['Spec', 'GM/OS', c.competitor], c.rows.map((r) => [r.feature, r.gmos, r.competitor])))
    + `<section><h2>Honest trade-offs</h2><h3>Where GM/OS wins</h3>${list(c.gmosWins)}<h3>Where ${e(c.competitor)} wins</h3>${list(c.competitorWins)}`
    + `<h3>Which should you pick?</h3><p>${e(c.bestFor)}</p><p>${e(PRICING_BLURB)}</p></section>`
    + section('Questions', faqHtml(comparisonFaq(c)))
    + section('Other comparisons', linkList(COMPARISONS.filter((o) => o.slug !== c.slug)
      .map((o) => ({ to: `/compare/${o.slug}`, title: `GM/OS vs ${o.competitor}` })))),
  );
}

export function featureBody(f) {
  const related = (f.related || []).map((slug) => FEATURE_PAGES.find((p) => p.slug === slug)).filter(Boolean);
  return page(
    crumbs([{ label: 'Features', to: '/features' }, { label: featureLabel(f) }])
    + `<h1>${e(f.h1)}</h1><p>${e(f.intro)}</p>`
    + section('Spec', `${specsHtml(f.bullets)}<p>${e(PRICING_BLURB)}</p>`)
    + (f.sections || []).map((s) => section(s.title, s.paragraphs.map((p) => `<p>${e(p)}</p>`).join(''))).join('')
    + section('Questions', faqHtml(featureFaq(f)))
    + (related.length ? section('Related tools', linkList(related.map((r) => ({ to: `/features/${r.slug}`, title: featureLabel(r) })))) : '')
    + (f.credit === 'lazygm' ? lazyGmNoticeHtml() : ''),
  );
}

export function pricingBody() {
  const { tiers, benefits, betaNote, riskReversal } = PRICING_COPY;
  const tierItems = tiers.map((t) => `<li><h3>${e(t.name)}</h3><p>${e(t.price)} ${e(t.cadence)}</p><p>${e(t.blurb)}</p>`
    + `${t.offer ? `<p>${e(t.offer)}</p>` : ''}${t.regularPrice ? `<p>${e(t.regularPrice)} after beta</p>` : ''}</li>`).join('');
  return page(
    crumbs([{ label: 'GM/OS', to: '/' }, { label: 'Pricing' }])
    + `<h1>${e(PRICING_COPY.h1)}</h1><p>${e(PRICING_COPY.intro)}</p>`
    + section('Price list', `<ul>${tierItems}</ul><p>${e(`${betaNote} ${riskReversal}`)}</p>`)
    + section('What GM/OS+ includes', `<ul>${benefits.map((b) => `<li>${e(b)}</li>`).join('')}</ul>`)
    + section('Questions', faqHtml(PRICING_FAQ)),
  );
}

export function homeBody() {
  return page(
    `<h1>${e(HOME_PAGE.h1)}</h1><p>${e(HOME_PAGE.lede)}</p>`
    + section('Tools for the table', linkList(FEATURE_PAGES.map((f) => ({ to: `/features/${f.slug}`, title: featureLabel(f) }))))
    + section(`${HOME_D20.title} (GM/OS+)`, `<p>${e(HOME_D20.lede)}</p><ul>${HOME_D20.items.map((i) => `<li><h3>${e(i.title)}</h3><p>${e(i.body)}</p></li>`).join('')}</ul><p>${e(HOME_D20.fine)}</p>`)
    + section('Price list', `<ul>${PRICING_COPY.tiers.map((t) => `<li>${e(t.name)}: ${e(t.price)} ${e(t.cadence)}</li>`).join('')}</ul><p><a href="/pricing">Pricing and plans</a></p>`)
    + section('Questions', faqHtml(HOME_FAQ)),
  );
}

// About / Help / Terms / PrivacyPolicy keep their long text in the React page;
// the static file carries the heading and what the page is.
export const staticBody = (p) => page(`<h1>${e(p.h1)}</h1><p>${e(p.description)}</p>`);

// --- Build ------------------------------------------------------------------

async function main() {
  if (!existsSync(INDEX)) {
    console.warn('[prerender-marketing] dist/index.html not found — skipping.');
    return;
  }
  const baseHtml = await readFile(INDEX, 'utf8');

  // The SPA catch-all shells (see the header comment): these must succeed.
  await writeFileIn('_app.html', neutralShell(baseHtml, { noindex: true }));
  await writeFileIn('_post.html', neutralShell(baseHtml, { noindex: false, title: 'GM/OS Blog' }));

  let written = 0;
  const attempt = async (label, fn) => {
    try { await fn(); written += 1; } catch (err) { console.warn(`[prerender-marketing] failed for ${label}: ${err.message}`); }
  };

  // Hubs.
  await attempt('compare hub', () => writePage('compare', injectBody(renderMeta(baseHtml, COMPARE_HUB), compareHubBody())));
  await attempt('features hub', () => writePage('features', injectBody(renderMeta(baseHtml, FEATURES_HUB), featuresHubBody())));

  // Comparison pages.
  for (const c of COMPARISONS) {
    await attempt(`compare/${c.slug}`, async () => {
      const path = `/compare/${c.slug}`;
      let html = renderMeta(baseHtml, {
        title: c.metaTitle, description: c.metaDescription, path, image: comparisonImage(c), imageAlt: ogAlt(c.h1),
      });
      html = injectJsonLd(html, [
        faqLd(comparisonFaq(c)),
        breadcrumbLd([{ name: 'Compare', item: `${SITE}/compare` }, { name: `${c.competitor} alternative`, item: SITE + path }]),
      ]);
      await writePage(`compare/${c.slug}`, injectBody(html, comparisonBody(c)));
    });
  }

  // Feature pages.
  for (const f of FEATURE_PAGES) {
    await attempt(`features/${f.slug}`, async () => {
      const path = `/features/${f.slug}`;
      let html = renderMeta(baseHtml, {
        title: f.metaTitle, description: f.metaDescription, path, image: featureImage(f), imageAlt: ogAlt(f.h1),
      });
      html = injectJsonLd(html, [
        faqLd(featureFaq(f)),
        breadcrumbLd([{ name: 'Features', item: `${SITE}/features` }, { name: f.h1, item: SITE + path }]),
      ]);
      await writePage(`features/${f.slug}`, injectBody(html, featureBody(f)));
    });
  }

  // Pricing.
  await attempt('pricing', async () => {
    let html = renderMeta(baseHtml, PRICING_PAGE);
    html = injectJsonLd(html, [
      faqLd(PRICING_FAQ),
      breadcrumbLd([{ name: 'GM/OS', item: `${SITE}/` }, { name: 'Pricing', item: SITE + PRICING_PAGE.path }]),
    ]);
    await writePage('pricing', injectBody(html, pricingBody()));
  });

  // About, Help, Terms, PrivacyPolicy.
  for (const p of STATIC_PAGES) {
    await attempt(p.path, () => writePage(p.path.slice(1), injectBody(renderMeta(baseHtml, p), staticBody(p))));
  }

  // Homepage: its own tags, schema and text, written LAST and in place, after the
  // clean base was used for every page above.
  try {
    let home = renderMeta(baseHtml, HOME_PAGE);
    home = injectJsonLd(home, homeJsonLd());
    await writeFile(INDEX, injectBody(home, homeBody()));
  } catch (err) { console.warn(`[prerender-marketing] homepage failed: ${err.message}`); }

  console.log(`[prerender-marketing] wrote ${written} marketing page(s), the homepage and the catch-all shells.`);
}

// Run only when executed directly (the tests import the body builders).
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((err) => {
    console.error(`[prerender-marketing] ${err.message}`);
    // The catch-all shells are required (see the header comment); fail the build.
    process.exitCode = 1;
  });
}
