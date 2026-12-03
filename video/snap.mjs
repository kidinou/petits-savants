// Dev helper: node snap.mjs out.png t1 t2 ...  → one contact sheet of frames (each 360 px wide).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const [out, ...times] = process.argv.slice(2);
const guides = process.env.GUIDES ? '#guides' : '';
const dir = mkdtempSync(path.join(tmpdir(), 'snap-'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('console', m => console.log('[page]', m.text()));
page.on('pageerror', e => console.log('[error]', e.message));
await page.goto('file://' + path.resolve('index.html') + '?lang=' + (process.env.L || 'fr') + guides);
await page.evaluate(() => window.ready);
const files = [];
for (const [i, t] of times.entries()) {
  await page.evaluate(t => window.renderAt(t), Number(t));
  const f = path.join(dir, String(i).padStart(3, '0') + '.png');
  await page.locator('#stage').screenshot({ path: f }); files.push(f);
}
await browser.close();
const w = Number(process.env.W || 360), cols = Math.min(times.length, Number(process.env.COLS || 4));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(dir, '%03d.png'), '-vf', `scale=${w}:-1,tile=${cols}x${Math.ceil(times.length / cols)}:padding=6:color=black`, '-frames:v', '1', out]);
console.log('wrote', out);
