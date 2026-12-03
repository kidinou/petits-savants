// Captures the app's TV screens in English into img-en/ for the English video, from the TV app
// (github.com/kidinou/tvapp, cloned next to this repo): the app's own store-images script, whose
// texts go through screens-en.json before each screenshot. Usage, from video/:
//   TVAPP=../../tvapp node capture-en.mjs
// Once the app ships its own English texts, capture those instead and drop the dictionary.
// Draws the Play Store images from the real app: the TV screenshots (1920×1080), the
// feature graphic (1024×500), the Android TV banner (1280×720) and the icon (512×512),
// into fastlane/metadata/android/<language>/images/. Run it again whenever the screens
// change, so the listing never shows an older app: `npm run store:images`.
//
// A demo family (Léa in GS, Hugo in CE1, Inès in PS) is seeded in the browser's storage,
// and Google Play is faked as "subscribed" so the lessons show without locks, except on the
// Premium page itself. Needs the Playwright Chromium (`npx playwright install chromium`).
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { writeFileSync } from "node:fs";
const DICT = JSON.parse(readFileSync(process.env.DICT || "screens-en.json", "utf8"));
const SEEN = {};

const root = (process.env.TVAPP || "../../tvapp") + "/";
const PORT = 8131, BASE = `http://localhost:${PORT}`;
const LANGS = ["fr-FR", "en-US"];
const out = process.env.OUT || "img-en";

const today = new Date(), day = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
const KIDS = [
  { id: "lea", name: "Léa", grade: "GS", color: "coral", animal: "🦊", limit: 30, off: [], created: day(30) },
  { id: "hugo", name: "Hugo", grade: "CE1", color: "blue", animal: "🐻", limit: 45, off: [], created: day(30) },
  { id: "ines", name: "Inès", grade: "PS", color: "purple", animal: "🐰", limit: 20, off: [], created: day(30) },
];
const days = {};
[14, 22, 9, 25, 18, 12].forEach((m, i) => { days[day(i + 1)] = { seconds: m * 60, lessons: 2 }; });
const PROGRESS = { lea: { done: {}, stats: {}, stars: 0, streak: 6, lastDay: day(1), days, badges: {}, owned: ["hat"], spent: 30, wear: "hat", quests: 2, perfect: 3 } };
const PLANS = [
  { id: "mensuel", price: "4,99 €", micros: 4990000, currency: "EUR", period: "P1M", trial: "P7D" },
  { id: "annuel", price: "39,99 €", micros: 39990000, currency: "EUR", period: "P1Y", trial: "P7D" },
];

const server = spawn(process.execPath, [join(root, "scripts/serve.mjs")], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

try {
  await waitForServer();
  mkdirSync(out, { recursive: true });

  const tv = await tvPage(true);
  // Léa has done 2 lessons of Langage today and earlier ones in other subjects.
  await tv.evaluate(() => {
    const S = window.PS_STORE, C = window.PS_CONTENT, c = S.child("lea");
    const subjects = C.subjectsFor(c);
    subjects[0].units[0].lessons.slice(0, 2).forEach((l) => S.recordLesson("lea", l, subjects[0].id, 5, 5));
    subjects[1].units[0].lessons.slice(0, 3).forEach((l) => S.recordLesson("lea", l, subjects[1].id, 4, 5));
  });
  // Those Nombres lessons were on other days: 2 today, so the next one is the daily quest.
  await tv.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("ps.data.v2")), days = data.progress.lea.days;
    Object.assign(days[Object.keys(days).sort().pop()], { lessons: 2, seconds: 16 * 60 });
    localStorage.setItem("ps.data.v2", JSON.stringify(data));
  });
  await tv.reload();
  await tv.click('[data-act=profile][data-arg="lea"]');
  await settle(tv, 1500);
  await shot(tv, "1-accueil");

  await tv.locator("[data-node=cur]").click(); // a new lesson: it teaches first
  await settle(tv, 1200);
  await shot(tv, "2-lecon");

  await tv.click("[data-act=teachSkip]");
  await tv.click("[data-act=teachStart]");
  await settle(tv, 1200);
  // the same first question as on the French screenshot: ball, rabbit, tomato, hand
  await tv.evaluate(() => {
    const S = window.PS_APP.S, q = S.questions[S.qi];
    Object.assign(q, { prompt: "Quel mot commence par le son [t] ?", answer: 2, speak: "Quel mot commence par ttt ?", options: [
      { emoji: "⚽", speak: "ballon", aria: "ballon" }, { emoji: "🐰", speak: "lapin", aria: "lapin" },
      { emoji: "🍅", speak: "tomate", aria: "tomate" }, { emoji: "✋", speak: "main", aria: "main" }] });
    window.PS_APP.screens[S.screen]();
  });
  await settle(tv, 600);
  await shot(tv, "3-exercice");

  // Finish the lesson: the third of the day, so the daily quest's confetti.
  for (let i = 0; i < 5; i++) {
    const q = await tv.evaluate(() => { const S = window.PS_APP.S; return S.questions[S.qi]; });
    await tv.click(`[data-act=answer][data-arg="${q.answer}"]`);
    await tv.click("[data-act=next]");
  }
  await tv.locator(".quest-banner").waitFor();
  await settle(tv, 900);
  await shot(tv, "4-bravo");

  await tv.click("[data-act=rewards]");
  await settle(tv, 1500);
  await shot(tv, "5-mon-animal");

  await tv.evaluate(() => window.PS_APP.go("profiles"));
  await tv.click("[data-act=parents]");
  for (const d of "1234") await tv.keyboard.press(d);
  await tv.click('[data-act=parentChild][data-arg="lea"]');
  await settle(tv, 600);
  await shot(tv, "6-espace-parents");

  // Tracing with a phone: the TV draws the child's finger live.
  await tracingShot();

  for (const [k, v] of Object.entries(SEEN)) if (v.length) console.log("left in French on", k, v);
  console.log("done");
} finally {
  await browser.close();
  server.kill();
}

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE + "/")).ok) return; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("the server did not start");
}

async function tvPage(premium) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  await page.addInitScript(([premium, plans]) => {
    window.AndroidBilling = {
      state: () => JSON.stringify({ connected: true, available: true, premium, plans }),
      buy() {}, refresh() {}, manage() {},
    };
  }, [premium, PLANS]);
  await page.goto(BASE + "/");
  await page.evaluate(([kids, progress]) => {
    localStorage.clear();
    localStorage.setItem("ps.data.v2", JSON.stringify({ v: 2, parent: { pin: "1234", voice: false, sfx: false }, children: kids, progress }));
  }, [KIDS, PROGRESS]);
  await page.reload();
  await page.locator("[data-act=profile]").first().waitFor();
  return page;
}

async function tracingShot() {
  const page = await tvPage(true);
  await page.waitForFunction(() => window.PS_LINK && window.PS_LINK.available);
  const code = await page.evaluate(() => window.PS_LINK.code);
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true })).newPage();
  await phone.goto(`${BASE}/phone/?c=${code}`);
  await phone.locator("text=Connecté à la télé").waitFor();
  await phone.click('button[data-act=profile][data-arg="lea"]');
  await page.locator(".path").waitFor();
  const writing = await page.evaluate(() => window.PS_CONTENT.subjectsFor(window.PS_STORE.child("lea")).findIndex((s) => s.id === "ecriture"));
  await page.evaluate((i) => window.PS_APP.actions.subject(String(i)), writing);
  await phone.locator("button[data-act=start]").first().click();
  await phone.click("button[data-act=teachSkip]");
  await phone.click("button[data-act=teachStart]");
  await phone.locator("canvas.board").waitFor();
  // Trace along the letter's own guide, sampled from where the TV draws it.
  const box = await phone.locator("canvas.board").boundingBox();
  const pts = await page.evaluate(() => {
    const c = document.createElement("canvas"), w = 500, h = 300;
    c.width = w; c.height = h;
    const ctx = c.getContext("2d"), S = window.PS_APP.S, q = S.questions[S.qi];
    const p = window.PS_TRACE.layout(ctx, q.glyph, w, h);
    ctx.fillStyle = "#000"; ctx.fillText(q.glyph, p.x, p.y);
    const data = ctx.getImageData(0, 0, w, h).data, rows = [];
    for (let y = 0; y < h; y += 6) {
      const xs = [];
      for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 128) xs.push(x);
      if (xs.length) rows.push([xs[0] + (xs[xs.length - 1] - xs[0]) / 2, y]);
    }
    return rows.map(([x, y]) => [x / w, y / h]);
  });
  if (pts.length) {
    await phone.mouse.move(box.x + pts[0][0] * box.width, box.y + pts[0][1] * box.height);
    await phone.mouse.down();
    for (const [x, y] of pts.slice(1)) await phone.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: 2 });
    await phone.mouse.up();
  }
  await settle(page, 900);
  await shot(page, "7-ecriture-telephone");
}

async function settle(page, ms) { await page.waitForTimeout(ms); }

async function shot(page, name) {
  // the English screens: every text node and label on the TV page, through the dictionary
  SEEN[name] = await page.evaluate((dict) => {
    const left = [];
    const tr = (s) => { const k = s.trim(), kn = k.replace(/\u00a0/g, " "); if (!k) return s; if (kn in dict) return s.replace(k, dict[kn]); if (/[a-zàâçéèêëîïôûùüÿœ]/i.test(k)) left.push(k); return s; };
    const FR = "LMMJVSD", EN = "MTWTFSS", one = [];
    const w0 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w0.nextNode());) if (/^[LMJVSD]$/.test(n.nodeValue.trim())) one.push(n);
    for (let i = 0; i + 7 <= one.length; i += 7) {
      const seq = one.slice(i, i + 7).map(n => n.nodeValue.trim()).join("");
      const s = [...Array(7).keys()].find(k => [...seq].every((c, j) => FR[(k + j) % 7] === c));
      if (s !== undefined) one.slice(i, i + 7).forEach((n, j) => { n.nodeValue = n.nodeValue.replace(/[LMJVSD]/, EN[(s + j) % 7]); });
    }
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) { if (n.parentElement.closest("script,style")) continue; n.nodeValue = tr(n.nodeValue); }
    return [...new Set(left)];
  }, DICT);
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(out, name + ".png") });
}

async function composed(file, width, height, html, alpha) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(BASE + "/index.html");
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(out, file), omitBackground: !!alpha });
  await page.close();
}

function fonts() {
  return `<style>
@font-face { font-family: Fredoka; font-weight: 700; src: url(${BASE}/fonts/fredoka-latin-700-normal.woff2) format("woff2"); }
@font-face { font-family: Nunito; font-weight: 800; src: url(${BASE}/fonts/nunito-latin-800-normal.woff2) format("woff2"); }
body { margin: 0; }
</style>`;
}

function featureGraphic(home) {
  return `<!doctype html><html><head><meta charset="utf-8">${fonts()}</head><body>
<div style="position:relative;width:1024px;height:500px;overflow:hidden;background:#1C8FD6;font-family:Nunito,sans-serif;color:#fff">
  <div style="position:absolute;right:-90px;top:150px;width:420px;height:420px;border-radius:50%;background:#FFC53D"></div>
  <div style="position:absolute;left:56px;top:70px;width:430px">
    <div style="font-family:Fredoka,sans-serif;font-weight:700;font-size:64px;line-height:1">Petits Savants</div>
    <div style="margin-top:22px;font-weight:800;font-size:32px;line-height:1.3">L'école à la maison,<br>sur la télé</div>
    <div style="margin-top:26px;display:inline-block;padding:10px 22px;border-radius:999px;background:#fff;color:#1E2B45;font-weight:800;font-size:22px">De la TPS au CE2</div>
  </div>
  <div style="position:absolute;left:500px;top:78px;width:500px;padding:10px;border-radius:20px;background:#1E2B45;box-shadow:0 20px 40px rgba(0,0,0,.25)">
    <img src="data:image/png;base64,${home}" style="display:block;width:480px;height:270px;border-radius:8px">
  </div>
  <div style="position:absolute;left:705px;top:378px;width:90px;height:20px;background:#2C3B58;clip-path:polygon(22% 0,78% 0,100% 100%,0 100%)"></div>
</div></body></html>`;
}

function icon() {
  const fox = readFileSync(join(root, "tizen/icon.png")).toString("base64");
  return `<!doctype html><html><head><meta charset="utf-8">${fonts()}</head><body style="background:transparent">
<img src="data:image/png;base64,${fox}" style="display:block;width:512px;height:512px;clip-path:inset(0 round 2px)"></body></html>`;
  // (A full-bleed square is what Play asks for; the 2 px corner rounding only keeps the PNG's
  // alpha channel, which Chromium drops from a fully opaque screenshot.)
}

function banner() {
  const fox = readFileSync(join(root, "tizen/icon.png")).toString("base64");
  return `<!doctype html><html><head><meta charset="utf-8">${fonts()}</head><body>
<div style="width:1280px;height:720px;display:flex;align-items:center;justify-content:center;gap:48px;background:#EEF7FF;font-family:Fredoka,sans-serif">
  <img src="data:image/png;base64,${fox}" style="width:300px;height:300px;border-radius:72px">
  <div style="display:flex;flex-direction:column;gap:14px">
    <div style="font-weight:700;font-size:118px;line-height:1;color:#C2501A">Petits Savants</div>
    <div style="font-family:Nunito,sans-serif;font-weight:800;font-size:44px;color:#1E2B45">L'école à la maison</div>
  </div>
</div></body></html>`;
}

function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  for (const sub of ["", "tvScreenshots", "phoneScreenshots"]) {
    mkdirSync(join(to, sub), { recursive: true });
    for (const f of readdirSyncSafe(join(from, sub))) if (f.endsWith(".png")) copyFileSync(join(from, sub, f), join(to, sub, f));
  }
}

function readdirSyncSafe(dir) {
  try { return readdirSync(dir); } catch { return []; }
}
