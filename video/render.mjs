// Renders the film: node render.mjs [fr|en]  →  out/petits-savants-tiktok[-en].mp4 (+ a version without music).
// node render.mjs 05-montreal-fr  →  out/series/05-montreal-fr.mp4: one episode of the series (story/series.html).
// Frames are drawn one by one from window.renderAt(t), so the result does not depend on the machine's speed.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const frames = path.join(here, 'out', 'frames');
mkdirSync(path.join(here, 'out', 'series'), { recursive: true });
const FPS = 30;
const LANG = process.argv[2] === '--worker' ? process.argv[5] : (process.argv[2] || 'fr');
// story-fr / story-en: the 3D story film (story/index.html), drawn with WebGL
const STORY = LANG.startsWith('story-'), SERIES = /^\d\d-/.test(LANG);
const url = 'file://' + (SERIES ? path.join(here, 'story', 'series.html') + '?ep=' + LANG : STORY ? path.join(here, 'story', 'index.html') + '?lang=' + LANG.slice(6) : path.join(here, 'index.html') + '?lang=' + LANG);
const LAUNCH = { args: ['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };

async function worker(from, to) {
  const browser = await chromium.launch(LAUNCH);
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('[page error]', e.message); process.exit(1); });
  await page.goto(url);
  await page.evaluate(() => window.ready);
  for (let i = from; i < to; i++) {
    await page.evaluate(t => window.renderAt(t), i / FPS);
    await page.screenshot({ path: path.join(frames, String(i).padStart(5, '0') + '.png'), clip: { x: 0, y: 0, width: 1080, height: 1920 } });
  }
  await browser.close();
}

if (process.argv[2] === '--worker') {
  await worker(Number(process.argv[3]), Number(process.argv[4]));
} else {
  const browser = await chromium.launch(LAUNCH), probe = await browser.newPage();
  await probe.goto(url); await probe.evaluate(() => window.ready);
  const duration = await probe.evaluate(() => window.DURATION); await browser.close();
  const total = Math.round(duration * FPS), N = Number(process.env.WORKERS || 4);
  const suffix = LANG === 'fr' ? '' : '-' + LANG, noMusic = (SERIES ? LANG.slice(-2) : STORY ? LANG.slice(6) : LANG.split('-')[0]) === 'fr' ? 'sans-musique' : 'no-music';
  rmSync(frames, { recursive: true, force: true }); mkdirSync(frames, { recursive: true });
  const t0 = Date.now();
  await Promise.all(Array.from({ length: N }, (_, k) => new Promise((res, rej) => {
    const a = Math.floor(total * k / N), b = Math.floor(total * (k + 1) / N);
    spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', a, b, LANG], { stdio: 'inherit' })
      .on('exit', c => c ? rej(new Error('worker failed')) : res());
  })));
  console.log(`${total} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const encode = (audio, out) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(frames, '%05d.png'), '-i', path.join(here, 'audio', audio),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '17',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-movflags', '+faststart', '-t', String(duration), path.join(here, 'out', out)], { stdio: 'inherit' });
  if (SERIES) { encode(`series/mix-${LANG}.wav`, `series/${LANG}.mp4`); encode(`series/mix-${LANG}-${noMusic}.wav`, `series/${LANG}-${noMusic}.mp4`); }
  else { encode(`mix${suffix}.wav`, `petits-savants-tiktok${suffix}.mp4`); encode(`mix${suffix}-${noMusic}.wav`, `petits-savants-tiktok${suffix}-${noMusic}.mp4`); }
  if (!process.env.KEEP_FRAMES) rmSync(frames, { recursive: true, force: true });
  console.log('done');
}
