// Thumbnails of the story film: node story/thumbs.mjs [lang t ...]  ->  out/thumb-story-<lang>.png (1080 x 1920)
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2);
const jobs = a.length ? [[a[0], Number(a[1]), a[2]]] : [['fr', -1], ['en', -1]];
const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
for (const [lang, t, out] of jobs) {
  await p.goto(`file://${here}/index.html?lang=${lang}`); await p.evaluate(() => window.ready);
  await p.evaluate(t => window.thumb(t), t);
  const f = out || path.join(here, '..', 'out', `thumb-story-${lang}.png`); await p.screenshot({ path: f }); console.log(f);
}
await b.close();
