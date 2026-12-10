// Generates the per-page share images (1200x630 JPEG) in public/og/ for the
// feature, comparison and pricing pages: Teenage Engineering look (paper, ink,
// signal orange, Archivo), the page headline, and a real product screenshot from
// public/marketing/. The list of images and their headlines comes from
// OG_TARGETS in src/lib/seoPages.js, so a new page only needs an entry there.
//
// Run by hand when a page is added or its headline changes, and commit the output:
//   node scripts/make-og-images.mjs
// It needs the Playwright Chromium that `npm run test:e2e` already uses. Nothing
// is downloaded; the fonts and screenshots are the ones in public/.
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { OG_TARGETS } from '../src/lib/seoPages.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = resolve(ROOT, 'public');
const OUT = resolve(PUBLIC, 'og');
const url = (p) => pathToFileURL(resolve(PUBLIC, p)).href;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Headline size by length so every title fits the left column in 4-5 lines or fewer.
const sizeFor = (text) => (text.length <= 34 ? 76 : text.length <= 52 ? 64 : 54);

function html({ headline, kicker, shot }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Archivo'; font-weight: 400 900; font-stretch: 62% 125%; src: url(${url('fonts/archivo.woff2')}) format('woff2'); }
@font-face { font-family: 'JetBrains Mono'; font-weight: 500; src: url(${url('fonts/jetbrains-mono-500.woff2')}) format('woff2'); }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; background: #ECEAE4; color: #161512; font-family: 'Archivo', sans-serif; position: relative; overflow: hidden; }
.rule { position: absolute; left: 56px; right: 56px; height: 2px; background: #161512; }
.top { top: 52px; } .bottom { bottom: 52px; }
.kicker { position: absolute; left: 56px; top: 68px; font: 500 20px 'JetBrains Mono', monospace; letter-spacing: 0.14em; }
.kicker b { color: #FF4D1C; font-weight: 500; }
h1 { position: absolute; left: 56px; top: 128px; width: 520px; font-weight: 850; font-stretch: 70%; font-size: ${sizeFor(headline)}px; line-height: 0.98; letter-spacing: -0.025em; }
.mark { position: absolute; left: 56px; bottom: 74px; font-weight: 900; font-stretch: 62%; font-size: 64px; line-height: 1; letter-spacing: -0.03em; }
.mark i { font-style: normal; color: #FF4D1C; }
.url { position: absolute; left: 56px; bottom: 22px; font: 500 18px 'JetBrains Mono', monospace; letter-spacing: 0.1em; color: #5A5751; }
.frame { position: absolute; left: 620px; top: 96px; width: 540px; height: 438px; border: 2px solid #161512; background: #fff; box-shadow: 10px 10px 0 #FF4D1C; overflow: hidden; }
.frame img { display: block; height: 100%; width: auto; max-width: none; object-fit: cover; object-position: left top; }
</style></head><body>
<div class="rule top"></div><div class="rule bottom"></div>
<div class="kicker"><b>■</b> ${esc(kicker)}</div>
<h1>${esc(headline)}</h1>
<div class="mark">GM<i>/</i>OS</div>
<div class="url">GMOS.APP</div>
<div class="frame"><img src="${url(`marketing/${shot}-light.webp`)}"></div>
</body></html>`;
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const tmp = join(tmpdir(), 'gmos-og');
  await mkdir(tmp, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    for (const t of OG_TARGETS) {
      const file = join(tmp, `${t.name}.html`);
      await writeFile(file, html(t));
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: resolve(OUT, `${t.name}.jpg`), type: 'jpeg', quality: 88 });
      console.log(`og/${t.name}.jpg`);
    }
  } finally {
    await browser.close();
    await rm(tmp, { recursive: true, force: true });
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
