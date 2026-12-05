// Thumbnails (covers to upload with each video): node thumbs.mjs [cut ...]  →  out/thumb-<cut>.png, 1080 × 1920.
// Title and badge sit inside the 3:4 middle that TikTok shows in profile grids.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const cuts = process.argv.slice(2).length ? process.argv.slice(2) : ['fr', 'en', 'fr-ecrans', 'fr-ardoise', 'fr-appli', 'en-appli'];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
for (const cut of cuts) {
  await page.goto(`file://${here}/index.html?lang=${cut}`);
  await page.evaluate(() => window.ready.then(() => window.thumb()));
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(here, 'out', `thumb-${cut}.png`) });
  console.log(`out/thumb-${cut}.png`);
}
await browser.close();
