// Quick check: one frame per shot (or the times given) -> a contact sheet. node story/snap.mjs <lang or episode id> <out.png> [t ...]
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const [lang = 'fr', out = '/tmp/sheet.png', ...ts] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text()); });
await p.goto(lang.includes("-") ? `file://${here}/series.html?ep=${lang}` : `file://${here}/index.html?lang=${lang}`);
await p.evaluate(() => window.ready);
const times = ts.length ? ts.map(Number) : await p.evaluate(() => { const s = window.STORY.shots, o = window.STORY.off; return s.map((x, i) => i + 1 < s.length ? (x[1] + s[i + 1][1]) / 2 + o : x[1] + o + 1.5); });
const dir = path.join(path.dirname(out), 'snaps'); mkdirSync(dir, { recursive: true });
const files = [];
for (const [i, t] of times.entries()) {
  const t0 = Date.now(); await p.evaluate(t => window.renderAt(t), t);
  const f = path.join(dir, `${String(i).padStart(2, '0')}.png`); await p.screenshot({ path: f }); files.push(f);
  console.log(t.toFixed(2), Date.now() - t0, 'ms');
}
await b.close();
const cols = 6, rows = Math.ceil(files.length / cols);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex',
  files.map((_, i) => `[${i}]scale=270:480[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') +
  `xstack=inputs=${files.length}:layout=` + files.map((_, i) => `${(i % cols) * 270}_${Math.floor(i / cols) * 480}`).join('|') + (files.length < cols * rows ? ':fill=white' : ''), out]);
