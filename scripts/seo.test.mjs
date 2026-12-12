// Guards for the SEO / prerender pipeline: the SPA catch-all stays free of
// homepage-only tags, every share image exists, the vercel.json rewrites keep
// real routes working, the static page text comes from the same data as the
// React pages, and nothing loads from a third-party font service.
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  neutralShell, renderMeta, injectBody, setMeta, lazyGmNoticeHtml,
} from './prerender-shared.mjs'
import {
  featureBody, comparisonBody, pricingBody, homeBody, compareHubBody, featuresHubBody,
} from './prerender-marketing.mjs'
import { postBody } from './prerender-blog.mjs'
import {
  FEATURE_PAGES, COMPARISONS, OG_TARGETS, COMPARE_HUB, FEATURES_HUB, PRICING_PAGE, STATIC_PAGES,
  featureImage, comparisonImage, ogImage, SITE,
} from '../src/lib/seoPages.js'
import { PAID_TIERS, FREE_TIER } from '../src/lib/plans.js'
import { LazyGMNotice } from '../src/components/legal/LazyGMAttribution.jsx'

const base = `<!doctype html><html><head>
    <title>Home</title>
    <meta name="description" content="Home description" />
    <meta name="keywords" content="a, b" />
    <meta property="og:title" content="Home" />
    <link rel="canonical" href="https://gmos.app/" />
    <meta property="og:url" content="https://gmos.app/" />
    <script id="seo-jsonld" type="application/ld+json">{"@type":"SoftwareApplication"}</script>
  </head><body><div id="root"></div></body></html>`

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

describe('SPA catch-all shells', () => {
  it('drop the homepage canonical, description and product schema', () => {
    const shell = neutralShell(base, { noindex: true })
    expect(shell).not.toMatch(/canonical/)
    expect(shell).not.toMatch(/og:url|og:title|name="description"|keywords/)
    expect(shell).not.toMatch(/SoftwareApplication/)
    expect(shell).toMatch(/<title>GM\/OS<\/title>/)
  })
  it('are noindex for unknown URLs but not for the blog-post fallback', () => {
    expect(neutralShell(base, { noindex: true })).toMatch(/<meta name="robots" content="noindex" \/>/)
    expect(neutralShell(base, { noindex: false })).not.toMatch(/robots/)
  })
})

describe('head tags', () => {
  it('bakes the page tags and an image alt, and keeps $ in values literal', () => {
    const html = renderMeta(base, { title: 'T', description: 'From $3.99 a month', path: '/pricing' })
    expect(html).toMatch(/<link rel="canonical" href="https:\/\/gmos\.app\/pricing" \/>/)
    expect(html).toMatch(/name="description" content="From \$3\.99 a month"/)
    expect(html).toMatch(/og:image:alt/)
    expect(html).toMatch(/twitter:image:alt/)
  })
  it('adds a missing tag and fills #root', () => {
    expect(setMeta(base, 'property', 'article:author', 'X')).toMatch(/article:author" content="X"/)
    expect(injectBody(base, '<p>hi</p>')).toMatch(/<div id="root"><p>hi<\/p><\/div>/)
  })
})

describe('prerendered page text comes from the page data', () => {
  it('feature pages carry the heading, intro, bullets, FAQ and extra sections', () => {
    for (const f of FEATURE_PAGES) {
      const t = text(featureBody(f))
      expect(t, f.slug).toContain(f.h1)
      expect(t).toContain(f.intro.slice(0, 60))
      for (const b of f.bullets) expect(t).toContain(b.title)
      for (const s of f.sections || []) expect(t).toContain(s.title)
    }
  })
  it('comparison pages carry the table and trade-offs', () => {
    for (const c of COMPARISONS) {
      const html = comparisonBody(c)
      expect(html, c.slug).toMatch(/<table>/)
      expect(text(html)).toContain(c.rows[0].competitor)
      for (const w of c.gmosWins) expect(text(html)).toContain(w.slice(0, 40))
    }
  })
  it('the pricing page lists every tier price from plans.js', () => {
    const t = text(pricingBody())
    for (const tier of [FREE_TIER, ...PAID_TIERS]) {
      expect(t).toContain(tier.name)
      expect(t).toContain(tier.price)
    }
  })
  it('the homepage and hubs have a heading and links into the site', () => {
    expect(homeBody()).toMatch(/<h1>Prep less\. Run better\.<\/h1>/)
    expect(compareHubBody()).toMatch(/href="\/compare\/world-anvil-alternative"/)
    expect(featuresHubBody()).toMatch(/href="\/features\/lazy-dm-prep-tool"/)
  })
  it('the Lazy GM attribution is the same statement the app shows', () => {
    const react = renderToStaticMarkup(React.createElement(LazyGMNotice))
    expect(text(lazyGmNoticeHtml())).toBe(text(react))
    const hrefs = (h) => [...h.matchAll(/href="([^"]+)"/g)].map((m) => m[1])
    expect(hrefs(lazyGmNoticeHtml())).toEqual(hrefs(react))
  })
  it('credits Sly Flourish on the Lazy DM page', () => {
    const f = FEATURE_PAGES.find((p) => p.credit === 'lazygm')
    expect(f).toBeTruthy()
    expect(featureBody(f)).toContain('Michael E. Shea')
  })
})

describe('share images', () => {
  it('every page references an image that is committed in public/og', () => {
    const urls = [
      COMPARE_HUB.image, FEATURES_HUB.image, PRICING_PAGE.image,
      ...FEATURE_PAGES.map(featureImage), ...COMPARISONS.map(comparisonImage),
    ]
    for (const u of urls) {
      expect(u.startsWith(`${SITE}/og/`), u).toBe(true)
      expect(existsSync(`public/og/${u.split('/og/')[1]}`), u).toBe(true)
    }
  })
  it('OG_TARGETS covers every referenced image', () => {
    const names = OG_TARGETS.map((t) => ogImage(t.name))
    for (const u of [COMPARE_HUB.image, FEATURES_HUB.image, PRICING_PAGE.image, ...FEATURE_PAGES.map(featureImage), ...COMPARISONS.map(comparisonImage)]) {
      expect(names).toContain(u)
    }
  })
})

describe('related links and sitemap', () => {
  it('every related feature slug exists', () => {
    const slugs = FEATURE_PAGES.map((f) => f.slug)
    for (const f of FEATURE_PAGES) for (const r of f.related) expect(slugs, `${f.slug} -> ${r}`).toContain(r)
  })
  it('the sitemap lists /pricing, the static pages and every feature page', () => {
    const src = readFileSync('api/sitemap.js', 'utf8')
    expect(src).toContain("'/pricing'")
    for (const p of STATIC_PAGES) expect(src).toContain(`'${p.path}'`)
    expect(src).toContain('FEATURE_PAGES.map')
  })
})

describe('vercel.json', () => {
  const cfg = JSON.parse(readFileSync('vercel.json', 'utf8'))
  it('keeps sitemap/rss rewrites first and sends the catch-all to the neutral shell', () => {
    const r = cfg.rewrites
    expect(r[0]).toEqual({ source: '/sitemap.xml', destination: '/api/sitemap' })
    expect(r[1]).toEqual({ source: '/rss.xml', destination: '/api/rss' })
    expect(r.at(-1)).toEqual({ source: '/(.*)', destination: '/_app.html' })
    const post = r.findIndex((x) => x.source === '/blog/:slug')
    expect(post).toBeGreaterThan(1)
    expect(post).toBeLessThan(r.length - 1)
    expect(r[post].destination).toBe('/_post.html')
  })
  it('does not allow any third-party font service', () => {
    const csp = cfg.headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value
    expect(csp).not.toMatch(/googleapis|gstatic/)
    expect(readFileSync('index.html', 'utf8')).not.toMatch(/googleapis|gstatic/)
    expect(readFileSync('src/components/marketing/marketing.css', 'utf8')).not.toMatch(/googleapis|gstatic/)
  })
  it('ships the self-hosted font files', () => {
    for (const f of ['archivo.woff2', 'jetbrains-mono-400.woff2', 'jetbrains-mono-500.woff2', 'jetbrains-mono-700.woff2', 'Archivo-OFL.txt', 'JetBrainsMono-OFL.txt']) {
      expect(existsSync(`public/fonts/${f}`), f).toBe(true)
    }
  })
  it('blog posts that use the Lazy GM method carry the source credit', () => {
    const cited = text(postBody({ slug: 'x', title: 'Prep', body: 'Try the Lazy GM method.' }))
    expect(cited).toContain('Michael E. Shea of SlyFlourish.com')
    expect(cited).toContain(text(lazyGmNoticeHtml()))
    expect(text(postBody({ slug: 'y', title: 'Maps', body: 'Draw a map.' }))).not.toContain('SlyFlourish')
  })
})
