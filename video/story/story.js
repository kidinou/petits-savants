// The story film in 3D (three.js): a blocky town where school happens on the TV, told by a kid.
// window.renderAt(seconds) draws one frame and depends only on the time, so frames can be rendered in any order.
import * as THREE from 'three';

const S = window.STORY, LANG = window.LANG, OFF = S.off;
const STR = {
  fr: { title: 'L\'école…<br><span class="k">DANS LA TÉLÉ</span> 📺', noAds: 'Zéro pub', noData: 'Aucune donnée collectée', tagline: "L'école à la maison, sur la télé", cta: 'Télécharger sur Google Play',
        ctaSub: 'Pour Android TV · Gratuit pour commencer', scan: 'Scanne avec ton téléphone', trace: 'Trace la lettre « L »' },
  en: { title: 'School…<br><span class="k">INSIDE THE TV</span> 📺', noAds: 'Zero ads', noData: 'No data collected', tagline: 'School at home, on the TV', cta: 'Download on Google Play',
        ctaSub: 'For Android TV · Free to start', scan: 'Scan with your phone', trace: 'Trace the letter “L”' },
}[LANG];
document.querySelectorAll('[data-s]').forEach(el => { el.innerHTML = STR[el.dataset.s]; });
document.documentElement.lang = LANG;
const SHOTS_DIR = LANG === 'fr' ? '../../img/' : '../img-en/';

// ---------------------------------------------------------------- helpers
const W = 1080, H = 1920;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k = clamp(k), k * k * (3 - 2 * k));
const easeOut = k => (k = clamp(k), 1 - Math.pow(1 - k, 3));
const easeIn = k => (k = clamp(k), k * k * k);
const back = k => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const arr = v => Array.isArray(v) ? v : [v.x, v.y, v.z];
const lerpV = (a, b, k) => { a = arr(a); b = arr(b); return V3(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); };
function rand(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 1200);

const mats = new Map();
function mat(color, opts) {
  const key = color + JSON.stringify(opts || {});
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, ...opts }));
  return mats.get(key);
}
function box(w, h, d, color, x = 0, y = 0, z = 0, parent, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'object' ? color : mat(color));
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; }
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  tex.redraw = (...a) => { draw(c.getContext('2d'), w, h, ...a); tex.needsUpdate = true; };
  tex.redraw(); return tex;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// ---------------------------------------------------------------- faces
function faceTex(kind, { fox = false } = {}) {
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    const ey = fox ? 104 : 112, ex = fox ? 62 : 52;
    if (kind === 'happy' || kind === 'laugh') {                    // closed, smiling eyes
      g.strokeStyle = '#1a1420'; g.lineWidth = 15; g.lineCap = 'round';
      for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * ex, ey + 12, 22, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    } else if (kind === 'wink') {
      g.fillStyle = '#1a1420'; g.beginPath(); g.ellipse(128 - ex, ey, 21, 30, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(128 - ex + 7, ey - 10, 8, 0, 7); g.fill();
      g.strokeStyle = '#1a1420'; g.lineWidth = 15; g.lineCap = 'round';
      g.beginPath(); g.arc(128 + ex, ey + 12, 22, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    } else {
      const big = kind === 'o' || kind === 'wow' ? 1.25 : 1;
      for (const s of [-1, 1]) {
        g.fillStyle = '#1a1420'; g.beginPath(); g.ellipse(128 + s * ex, ey, 21 * big, 30 * big, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(128 + s * ex + 7, ey - 10, 8 * big, 0, 7); g.fill();
      }
      if (kind === 'plead') {                                      // eyebrows up in the middle
        g.strokeStyle = '#1a1420'; g.lineWidth = 9; g.lineCap = 'round';
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * (ex + 26), ey - 46); g.lineTo(128 + s * (ex - 16), ey - 60); g.stroke(); }
      }
    }
    g.fillStyle = 'rgba(255,110,120,.45)';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * (fox ? 92 : 84), ey + 46, 22, 13, 0, 0, 7); g.fill(); }
    if (fox) return;                                               // the fox's mouth is on its muzzle
    g.fillStyle = '#1a1420'; g.strokeStyle = '#1a1420'; g.lineWidth = 11; g.lineCap = 'round';
    if (kind === 'o' || kind === 'wow') { g.beginPath(); g.ellipse(128, 196, 17, 22, 0, 0, 7); g.fill(); }
    else if (kind === 'open' || kind === 'laugh' || kind === 'plead') {
      g.beginPath(); g.moveTo(92, 180); g.quadraticCurveTo(128, 236, 164, 180); g.closePath(); g.fill();
      g.fillStyle = '#ff7d8a'; g.beginPath(); g.ellipse(128, 206, 16, 8, 0, 0, 7); g.fill();
    } else if (kind === 'neutral') { g.beginPath(); g.moveTo(104, 194); g.lineTo(152, 194); g.stroke(); }
    else { g.beginPath(); g.arc(128, 168, 34, Math.PI * .2, Math.PI * .8); g.stroke(); }
  });
}
const FACES = {}; for (const k of ['smile', 'open', 'o', 'happy', 'laugh', 'neutral', 'plead', 'wow', 'wink']) FACES[k] = faceTex(k);
const FOXFACES = {}; for (const k of ['smile', 'happy', 'o', 'wink']) FOXFACES[k] = faceTex(k, { fox: true });

// ---------------------------------------------------------------- characters
const people = [];
function makePerson(o) {
  const root = group(), body = group(root);
  const P = { root, body, o };
  P.legL = group(body, -0.52, 2, 0); box(0.95, 2, 0.95, o.pants, 0, -1, 0, P.legL); box(0.98, 0.45, 1.1, o.shoes || '#f4f4f4', 0, -1.8, 0.07, P.legL);
  P.legR = group(body, 0.52, 2, 0); box(0.95, 2, 0.95, o.pants, 0, -1, 0, P.legR); box(0.98, 0.45, 1.1, o.shoes || '#f4f4f4', 0, -1.8, 0.07, P.legR);
  P.torso = group(body, 0, 2, 0);
  box(2.05, 2.05, 1.05, o.shirt, 0, 1.02, 0, P.torso);
  if (o.star) box(0.6, 0.6, 0.08, '#fff3a0', 0, 1.15, 0.55, P.torso);
  P.armL = group(P.torso, -1.5, 1.85, 0); box(0.92, 2, 0.92, o.shirt, 0, -0.8, 0, P.armL); box(0.8, 0.5, 0.8, o.skin, 0, -1.95, 0, P.armL);
  P.armR = group(P.torso, 1.5, 1.85, 0); box(0.92, 2, 0.92, o.shirt, 0, -0.8, 0, P.armR); box(0.8, 0.5, 0.8, o.skin, 0, -1.95, 0, P.armR);
  P.head = group(P.torso, 0, 2.05, 0);
  box(1.75, 1.75, 1.75, o.skin, 0, 0.9, 0, P.head);
  P.face = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: FACES.smile, transparent: true }));
  P.face.position.set(0, 0.9, 0.885); P.head.add(P.face);
  const hc = o.hair;
  if (o.hairStyle === 'spiky') {
    box(1.85, 0.5, 1.85, hc, 0, 1.9, 0, P.head); box(1.85, 0.6, 0.4, hc, 0, 1.55, -0.75, P.head);
    for (let i = 0; i < 4; i++) { const s = box(0.5, 0.6, 0.5, hc, -0.6 + i * 0.4, 2.25, 0.3 - (i % 2) * 0.5, P.head); s.rotation.z = (i - 1.5) * 0.25; }
    box(1.85, 0.35, 0.3, hc, 0, 1.65, 0.85, P.head);
  } else if (o.hairStyle === 'buns') {
    box(1.85, 0.45, 1.85, hc, 0, 1.88, 0, P.head); box(1.85, 1.1, 0.35, hc, 0, 1.35, -0.78, P.head);
    for (const s of [-1, 1]) box(0.75, 0.75, 0.75, hc, s * 0.85, 2.2, -0.1, P.head);
  } else if (o.hairStyle === 'long') {
    box(1.9, 0.45, 1.9, hc, 0, 1.9, 0, P.head); box(1.95, 2.2, 0.4, hc, 0, 0.75, -0.8, P.head);
    for (const s of [-1, 1]) box(0.35, 1.9, 1.5, hc, s * 0.95, 0.95, -0.15, P.head);
  } else {
    box(1.85, 0.4, 1.85, hc, 0, 1.88, 0, P.head); box(1.85, 0.7, 0.35, hc, 0, 1.5, -0.77, P.head);
  }
  root.scale.setScalar(o.scale || 1);
  root.traverse(m => { if (m.isMesh && m !== P.face) m.castShadow = true; });
  people.push(P); return P;
}
function pose(P, { x = 0, y = 0, z = 0, ry = 0, sit = false, face = 'smile', armL = 0.08, armR = 0.08, fwdL = 0, fwdR = 0, look = 0, nod = 0, legs = 0, hop = 0, lean = 0 } = {}) {
  P.root.position.set(x, y + hop, z); P.root.rotation.y = ry; P.root.visible = true;
  P.body.position.y = sit ? -0.15 : 0;
  P.legL.rotation.set(sit ? -Math.PI / 2 : legs, 0, 0); P.legR.rotation.set(sit ? -Math.PI / 2 : -legs, 0, 0);
  P.torso.rotation.x = lean;
  P.armL.rotation.set(-fwdL, 0, -armL); P.armR.rotation.set(-fwdR, 0, armR);
  P.head.rotation.set(nod, look, 0);
  P.face.material.map = FACES[face] || FACES.smile;
}

// The fox: the app's mascot, in blocks: orange, white muzzle and belly, red scarf, brown feet, purple party hat.
function makeFox() {
  const O = '#f28a2e', Wt = '#fff8ee', D = '#7a4a2b';
  const root = group(), body = group(root);
  const F = { root, body };
  F.legL = group(body, -0.5, 1.5, 0); box(0.85, 1.5, 0.85, O, 0, -0.75, 0, F.legL); box(0.95, 0.5, 1.15, D, 0, -1.3, 0.1, F.legL);
  F.legR = group(body, 0.5, 1.5, 0); box(0.85, 1.5, 0.85, O, 0, -0.75, 0, F.legR); box(0.95, 0.5, 1.15, D, 0, -1.3, 0.1, F.legR);
  F.torso = group(body, 0, 1.5, 0);
  box(2.1, 2.1, 1.5, O, 0, 1.05, 0, F.torso); box(1.3, 1.5, 0.1, Wt, 0, 0.85, 0.76, F.torso);
  box(2.3, 0.45, 1.7, '#e5372f', 0, 2.05, 0, F.torso); box(0.55, 0.9, 0.2, '#e5372f', 0.55, 1.6, 0.86, F.torso);
  F.armL = group(F.torso, -1.35, 1.75, 0); box(0.75, 1.6, 0.75, O, 0, -0.65, 0, F.armL); box(0.8, 0.45, 0.8, D, 0, -1.45, 0, F.armL);
  F.armR = group(F.torso, 1.35, 1.75, 0); box(0.75, 1.6, 0.75, O, 0, -0.65, 0, F.armR); box(0.8, 0.45, 0.8, D, 0, -1.45, 0, F.armR);
  F.tail = group(F.torso, 0, 0.5, -0.75);
  const t1 = box(1, 1, 1.6, O, 0, 0.2, -0.7, F.tail); t1.rotation.x = 0.5;
  const t2 = box(0.9, 0.9, 0.9, Wt, 0, 0.95, -1.35, F.tail); t2.rotation.x = 0.5;
  F.head = group(F.torso, 0, 2.25, 0);
  box(2.4, 2.1, 2, O, 0, 1.05, 0, F.head);
  box(0.75, 0.9, 0.1, Wt, -0.8, 0.55, 1.01, F.head); box(0.75, 0.9, 0.1, Wt, 0.8, 0.55, 1.01, F.head);
  F.face = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: FOXFACES.smile, transparent: true }));
  F.face.position.set(0, 1.15, 1.02); F.head.add(F.face);
  box(1.2, 0.75, 0.8, Wt, 0, 0.5, 1.25, F.head);                     // muzzle
  box(0.45, 0.32, 0.2, '#22181a', 0, 0.82, 1.66, F.head);              // nose
  F.mouth = box(0.42, 0.3, 0.08, '#5a1d22', 0, 0.3, 1.66, F.head, false);
  for (const s of [-1, 1]) {                                          // ears
    const e = group(F.head, s * 0.8, 2.05, 0); e.rotation.z = -s * 0.18;
    box(0.75, 0.95, 0.5, O, 0, 0.45, 0, e); box(0.42, 0.6, 0.1, Wt, 0, 0.4, 0.26, e); box(0.75, 0.3, 0.5, D, 0, 0.98, 0, e);
  }
  F.hat = group(F.head, 0.25, 2.1, 0);                                 // party hat, as in the app
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.4, 4), mat('#8a5cf6')); cone.rotation.y = Math.PI / 4; cone.position.y = 0.7; cone.castShadow = true; F.hat.add(cone);
  box(0.32, 0.32, 0.32, '#ffd43b', 0, 1.5, 0, F.hat); box(0.95, 0.15, 0.95, '#ffd43b', 0, 0.08, 0, F.hat);
  F.hat.rotation.z = -0.2;
  root.traverse(m => { if (m.isMesh && m !== F.face) m.castShadow = true; });
  return F;
}
function foxPose(F, { x = 0, y = 0, z = 0, ry = 0, face = 'smile', armL = 0.12, armR = 0.12, fwdL = 0, fwdR = 0, legs = 0, mouth = 0, look = 0, nod = 0, tail = 0, scale = 1, crouch = 0, spin = 0 } = {}) {
  F.root.visible = true; F.root.position.set(x, y, z); F.root.rotation.set(spin, ry, 0); F.root.scale.setScalar(scale);
  F.body.position.y = -crouch * 0.6; F.body.scale.y = 1 - crouch * 0.15;
  F.legL.rotation.x = legs; F.legR.rotation.x = -legs;
  F.armL.rotation.set(-fwdL, 0, -armL); F.armR.rotation.set(-fwdR, 0, armR);
  F.head.rotation.set(nod, look, 0); F.tail.rotation.set(0, tail, 0);
  F.face.material.map = FOXFACES[face] || FOXFACES.smile;
  F.mouth.scale.set(1, 0.4 + mouth * 2.2, 1); F.mouth.position.y = 0.3 - mouth * 0.18;
}

// ---------------------------------------------------------------- textures of the app
const loader = new THREE.TextureLoader();
const loads = [];
function img(name) {
  const t = loader.load(SHOTS_DIR + name); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  loads.push(new Promise(r => { const iv = setInterval(() => { if (t.image && t.image.complete) { clearInterval(iv); r(); } }, 20); }));
  return t;
}
const TEX = { home: img('1-accueil.png'), lesson: img('2-lecon.png'), exo: img('3-exercice.png'), parents: img('6-espace-parents.png') };
const qrBits = (() => { const r = rand(7), n = 25, b = []; for (let i = 0; i < n * n; i++) b.push(r() > 0.5); return { n, b }; })();
function drawQR(g, x, y, s) {
  const { n, b } = qrBits, c = s / n;
  g.fillStyle = '#fff'; g.fillRect(x - c * 2, y - c * 2, s + c * 4, s + c * 4); g.fillStyle = '#111827';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (b[i * n + j]) g.fillRect(x + i * c, y + j * c, c + .5, c + .5);
  for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    g.fillStyle = '#fff'; g.fillRect(x + fx * c - c, y + fy * c - c, 9 * c, 9 * c);
    g.fillStyle = '#111827'; g.fillRect(x + fx * c, y + fy * c, 7 * c, 7 * c);
    g.fillStyle = '#fff'; g.fillRect(x + (fx + 1) * c, y + (fy + 1) * c, 5 * c, 5 * c);
    g.fillStyle = '#111827'; g.fillRect(x + (fx + 2) * c, y + (fy + 2) * c, 3 * c, 3 * c);
  }
}
TEX.qr = canvasTex(1280, 720, (g, w, h) => {
  g.fillStyle = '#eef4ff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; rr(g, 70, 70, w - 140, h - 140, 40); g.fill();
  g.fillStyle = '#1c2340'; g.font = '700 64px Fredoka'; g.textAlign = 'center'; g.fillText(STR.scan, w / 2, 170);
  drawQR(g, w / 2 - 190, 230, 380);
});
// the phone's screen: off, glowing, camera on the QR code, or the slate with the letter being traced
const phoneTex = canvasTex(400, 820, (g, w, h, mode = 'off', p = 0, t = 0) => {
  if (mode === 'off') { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2a3042'); gr.addColorStop(1, '#0b0e16'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .6, 0); g.lineTo(0, h * .5); g.fill(); return; }
  if (mode === 'glow') { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * .6); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(.4, '#ffd43b'); gr.addColorStop(1, '#f59f00');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 150px Fredoka'; g.textAlign = 'center'; g.fillText('✦', w / 2, h / 2 + 50); return; }
  if (mode === 'camera') {
    g.fillStyle = '#20263a'; g.fillRect(0, 0, w, h); drawQR(g, 60, 250, 280);
    g.strokeStyle = p > 0.99 ? '#22c55e' : '#fff'; g.lineWidth = 12; const k = 40;
    for (const [x, y, sx, sy] of [[40, 230, 1, 1], [360, 230, -1, 1], [40, 550, 1, -1], [360, 550, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * k); g.lineTo(x, y); g.lineTo(x + sx * k, y); g.stroke(); }
    if (p < 0.99) { g.fillStyle = 'rgba(34,197,94,.85)'; g.fillRect(50, 240 + 300 * ((t * 1.6) % 1), 300, 8); }
    else { g.fillStyle = '#22c55e'; g.beginPath(); g.arc(w / 2, 700, 46, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(178, 700); g.lineTo(195, 718); g.lineTo(226, 684); g.stroke(); }
    return;
  }
  // slate
  g.fillStyle = '#f7f9fc'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1c2340'; g.font = '700 34px Fredoka'; g.textAlign = 'center'; g.fillText(STR.trace, w / 2, 90);
  g.setLineDash([16, 12]); g.strokeStyle = '#9fb3cc'; g.lineWidth = 8; g.lineJoin = 'round';
  rr(g, 120, 190, 70, 430, 30); g.stroke(); rr(g, 120, 560, 190, 70, 30); g.stroke(); g.setLineDash([]);
  if (p > 0) {
    g.strokeStyle = '#1e88e5'; g.lineWidth = 30; g.lineCap = 'round'; g.lineJoin = 'round';
    const a = clamp(p / 0.7), b = clamp((p - 0.7) / 0.3);
    g.beginPath(); g.moveTo(155, 225); g.lineTo(155, 225 + 370 * a); if (b > 0) g.lineTo(155 + 120 * b, 595); g.stroke();
  }
  if (p >= 1) { g.fillStyle = '#ffd43b'; g.font = '700 110px Fredoka'; g.fillText('★', 300, 330); }
});
const clockTex = canvasTex(256, 256, (g, w, h, min = 0) => {
  g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#1c2340'; g.stroke();
  g.fillStyle = '#1c2340'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 96 - 5, 128 - Math.cos(a) * 96 - 5, 10, 10); }
  const hand = (a, len, wd) => { g.save(); g.translate(128, 128); g.rotate(a); g.fillRect(-wd / 2, -len, wd, len + 12); g.restore(); };
  hand((8 + min / 60) / 12 * Math.PI * 2, 58, 14); g.fillStyle = '#e5372f'; hand(min / 60 * Math.PI * 2, 92, 9);
  g.beginPath(); g.arc(128, 128, 11, 0, 7); g.fill();
});
const sparkTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,236,150,.9)'); gr.addColorStop(1, 'rgba(255,200,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const raysTex = canvasTex(512, 512, (g) => { g.translate(256, 256); for (let i = 0; i < 14; i++) { g.rotate(Math.PI * 2 / 14); const gr = g.createLinearGradient(0, 0, 0, -256); gr.addColorStop(0, 'rgba(255,230,120,.9)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-34, -256); g.lineTo(34, -256); g.lineTo(10, 0); g.fill(); } });

// ---------------------------------------------------------------- the town
const town = new THREE.Scene();
town.background = new THREE.Color('#8fd0ff'); town.fog = new THREE.Fog('#cfeeff', 140, 420);
const tHemi = new THREE.HemisphereLight('#ffffff', '#6f9a5a', 1.25); town.add(tHemi);
const sun = new THREE.DirectionalLight('#fff4dd', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 }); sun.shadow.bias = -0.0005;
town.add(sun, sun.target);
function sunAt(x, y, z) { sun.target.position.set(x, y, z); sun.position.set(x + 70, y + 120, z + 60); }
box(900, 1, 900, '#74c655', 0, -0.5, 0, town, false).castShadow = false;
{ const r = rand(3); for (let i = 0; i < 60; i++) box(10 + r() * 20, 0.05, 10 + r() * 20, '#6bbd4c', (r() - .5) * 400, 0.02, (r() - .5) * 400, town, false); }
// roads: one along x, one going north to the square
box(400, 0.2, 9, '#5d6470', 0, 0.1, 0, town, false); box(9, 0.2, 140, '#5d6470', 0, 0.1, 70, town, false);
for (let x = -195; x < 200; x += 8) box(3.5, 0.05, 0.4, '#f4f4f4', x, 0.22, 0, town, false);
box(400, 0.35, 2.4, '#d9d6cf', 0, 0.17, -5.7, town, false); box(400, 0.35, 2.4, '#d9d6cf', 0, 0.17, 5.7, town, false);
// the square, north of the road
box(44, 0.3, 34, '#efe6d2', 0, 0.15, -26, town, false);
for (let i = -20; i <= 20; i += 4) box(0.15, 0.32, 34, '#ded3bb', i, 0.16, -26, town, false);
// clock tower
const tower = group(town, -14, 0, -32);
box(6, 20, 6, '#c86b4a', 0, 10, 0, tower); box(7, 1, 7, '#efe6d2', 0, 20.5, 0, tower);
box(5, 4, 5, '#c86b4a', 0, 23, 0, tower);
{ const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 5, 4), mat('#3d5a99')); roof.rotation.y = Math.PI / 4; roof.position.y = 27.5; roof.castShadow = true; tower.add(roof); }
const clockFace = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.MeshBasicMaterial({ map: clockTex })); clockFace.position.set(0, 17, 3.02); tower.add(clockFace);
// the big TV on the square
const bigTV = group(town, 10, 0, -38);
box(1.2, 7, 1.2, '#3b4252', -7, 3.5, 0, bigTV); box(1.2, 7, 1.2, '#3b4252', 7, 3.5, 0, bigTV);
box(20.5, 12, 1.2, '#1c2030', 0, 12.8, 0, bigTV);
const bigScreenMat = new THREE.MeshBasicMaterial({ map: TEX.exo, toneMapped: false });
const bigScreen = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 10.8), bigScreenMat); bigScreen.position.set(0, 12.8, 0.62); bigTV.add(bigScreen);
// houses on both sides of the road; windows light up when the TVs come on
const windows = [];
const HOUSE_COLORS = ['#f6c85f', '#9fd8e8', '#f4a3a8', '#b8e08a', '#f7efe1', '#c9b6f2', '#ffd6a5'];
const ROOF_COLORS = ['#3d5a99', '#c2453c', '#5a3e36', '#2f7a63'];
function makeHouse(x, z, face, seed, special = false) {
  const r = rand(seed), g = group(town, x, 0, z); g.rotation.y = face > 0 ? 0 : Math.PI;
  const w = 11 + r() * 3, h = 7 + r() * 3, d = 9;
  box(w, h, d, special ? '#f6c85f' : HOUSE_COLORS[seed % HOUSE_COLORS.length], 0, h / 2, 0, g);
  const roof = group(g, 0, h, 0);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 5, 4), mat(special ? '#c2453c' : ROOF_COLORS[seed % 4]));
  cone.rotation.y = Math.PI / 4; cone.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); cone.position.y = 2.5; cone.castShadow = true; roof.add(cone);
  box(2, h * 0.42, 0.3, '#7a4a2b', 0, h * 0.21, d / 2 + 0.1, g);
  const wins = [];
  for (const wx of [-w * 0.3, w * 0.3]) for (const wy of h > 8.5 ? [h * 0.35, h * 0.72] : [h * 0.5]) {
    const m = new THREE.MeshLambertMaterial({ color: '#3e5878', emissive: '#000000' });
    box(2.2, 1.9, 0.2, '#ffffff', wx, wy, d / 2 + 0.05, g, false);
    const pane = box(1.8, 1.5, 0.22, m, wx, wy, d / 2 + 0.08, g, false); wins.push(m);
  }
  windows.push({ x, mats: wins });
  return { g, roof, h, w, d };
}
let seed = 11;
for (let x = -150; x <= 150; x += 17) {
  if (Math.abs(x) < 26) continue;
  makeHouse(x, -14, 1, seed++); makeHouse(x + 8, 14, -1, seed++);
}
const home = makeHouse(40, -30, 1, 99, true);             // the narrator's house, behind the square
// trees
function tree(x, z, s = 1) { const g = group(town, x, 0, z); box(0.9 * s, 3 * s, 0.9 * s, '#7a4a2b', 0, 1.5 * s, 0, g); box(4 * s, 3.4 * s, 4 * s, '#3fa34d', 0, 4.4 * s, 0, g); box(2.6 * s, 2 * s, 2.6 * s, '#4cb85a', 0.3 * s, 6.6 * s, 0.2 * s, g); return g; }
{ const r = rand(5); for (let i = 0; i < 140; i++) { const x = (r() - .5) * 340, z = (r() - .5) * 340; if (Math.abs(z) < 24 || (Math.abs(x) < 30 && z < 0 && z > -50) || (Math.abs(x) < 8)) continue; tree(x, z, 0.8 + r() * 0.6); } }
// mountains and clouds
{ const r = rand(9); for (let i = 0; i < 18; i++) {
  const a = i / 18 * Math.PI * 2 + r() * 0.2, dist = 260 + r() * 60, hgt = 70 + r() * 70, rad = 45 + r() * 35;
  const m = new THREE.Mesh(new THREE.ConeGeometry(rad, hgt, 6), new THREE.MeshLambertMaterial({ color: '#7fa889', flatShading: true }));
  m.position.set(Math.cos(a) * dist, hgt / 2 - 2, Math.sin(a) * dist); town.add(m);
  const c = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.34, hgt * 0.34, 6), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }));
  c.position.set(m.position.x, hgt - 2 - hgt * 0.17 + 0.5, m.position.z); town.add(c);
} }
const clouds = [];
{ const r = rand(21); for (let i = 0; i < 16; i++) { const g = group(town, (r() - .5) * 360, 55 + r() * 30, -60 - r() * 200); for (let k = 0; k < 4; k++) box(10 + r() * 8, 4 + r() * 3, 8, '#ffffff', k * 6 - 9, r() * 2, 0, g, false); clouds.push(g); } }
// townspeople on the square
const SKINS = ['#8d5a3b', '#f1c27d', '#c68642', '#e0ac69', '#5a3825'];
const SHIRTS = ['#e4572e', '#3fae5a', '#2e86de', '#ffd43b', '#9b59b6', '#ff8fab', '#20a39e'];
const crowd = [];
{ const r = rand(31); for (let i = 0; i < 12; i++) crowd.push(makePerson({ skin: SKINS[i % 5], shirt: SHIRTS[i % 7], pants: ['#34495e', '#2c3e50', '#6c5ce7', '#795548'][i % 4],
  hair: ['#2b1a12', '#5a3825', '#111', '#c48a3a'][i % 4], hairStyle: ['short', 'long', 'buns', 'spiky'][i % 4], scale: i % 3 === 2 ? 0.75 : 1 })); }
crowd.forEach(p => town.add(p.root));

// ---------------------------------------------------------------- the living room
const room = new THREE.Scene();
room.background = new THREE.Color('#f3d9b1');
const rHemi = new THREE.HemisphereLight('#fff6e8', '#c9a27a', 1.7); room.add(rHemi);
const rSun = new THREE.DirectionalLight('#fff2d8', 1.5); rSun.position.set(-30, 40, 20); rSun.castShadow = true; rSun.shadow.mapSize.set(2048, 2048);
Object.assign(rSun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); rSun.shadow.bias = -0.0005; room.add(rSun);
const tvLight = new THREE.PointLight('#bfe0ff', 0, 40, 1.2); tvLight.position.set(0, 7, -5); room.add(tvLight);
const lamp = new THREE.PointLight('#ffb85c', 0, 60, 1.4); lamp.position.set(11, 9, -6); room.add(lamp);
const floorTex = canvasTex(512, 512, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c99563' : '#d3a06e'; g.fillRect(0, i * 64, 512, 64); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(((i * 197) % 400) + 40, i * 64, 4, 64); } });
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 5);
box(60, 1, 60, new THREE.MeshLambertMaterial({ map: floorTex }), 0, -0.5, 0, room, false);
const wallMat = new THREE.MeshLambertMaterial({ color: '#f7dcae' });
box(60, 30, 1, wallMat, 0, 15, -11, room, false);
box(1, 30, 60, wallMat, -17, 15, 0, room, false); box(1, 30, 60, wallMat, 17, 15, 0, room, false);
box(60, 1, 1, '#ffffff', 0, 0.5, -10.4, room, false);
const ceiling = box(60, 1, 60, '#fff7ea', 0, 18.5, 0, room, false);
// window on the left wall
box(0.4, 9, 11, '#ffffff', -16.4, 9, -1, room, false);
const winMat = new THREE.MeshBasicMaterial({ color: '#9fdcff' }); box(0.45, 8, 10, winMat, -16.35, 9, -1, room, false);
box(0.5, 0.4, 10, '#ffffff', -16.3, 9, -1, room, false); box(0.5, 8, 0.4, '#ffffff', -16.3, 9, -1, room, false);
// TV on its cabinet
box(16, 2.6, 3.4, '#8b5a3c', 0, 1.3, -9, room); box(15.4, 0.2, 3, '#a8714d', 0, 2.65, -9, room);
const tvG = group(room, 0, 0, -9);
box(1.2, 0.5, 1.6, '#2b2f3a', 0, 2.95, 0, tvG); box(0.5, 1, 0.4, '#2b2f3a', 0, 3.5, 0, tvG);
box(13.4, 7.8, 0.7, '#1c2030', 0, 7.8, 0, tvG);
const screenMat = new THREE.MeshBasicMaterial({ map: TEX.exo, toneMapped: false });
const screen = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 7.09), screenMat); screen.position.set(0, 7.8, 0.37); tvG.add(screen);
const screenGlowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, toneMapped: false });
const screenGlow = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 7.09), screenGlowMat); screenGlow.position.set(0, 7.8, 0.38); tvG.add(screenGlow);
const tvButton = box(0.6, 0.6, 0.3, '#e5372f', 5.9, 4.35, 0.4, tvG, false);
// sofa, rug, table, plant, lamp
box(16, 0.08, 11, '#ffcf5a', 0, 0.04, 2, room, false); box(14.6, 0.09, 9.6, '#ffb84d', 0, 0.05, 2, room, false);
const sofa = group(room, 0, 0, 10);
box(15, 2, 4.4, '#4b6bd6', 0, 1.6, 0, sofa); box(15, 4.2, 1.4, '#3f5cc4', 0, 3.5, 1.7, sofa);
box(1.4, 3.2, 4.4, '#3f5cc4', -7.5, 2.2, 0, sofa); box(1.4, 3.2, 4.4, '#3f5cc4', 7.5, 2.2, 0, sofa);
const table = group(room, -8.5, 0, 4);
box(5, 0.4, 3, '#a8714d', 0, 2, 0, table); for (const [a, b] of [[-2, -1.1], [2, -1.1], [-2, 1.1], [2, 1.1]]) box(0.35, 1.8, 0.35, '#8b5a3c', a, 0.9, b, table);
const plant = group(room, -13, 0, -8); box(2.4, 2.4, 2.4, '#e07a5f', 0, 1.2, 0, plant); box(3.4, 3.4, 3.4, '#3fa34d', 0, 4.2, 0, plant); box(2.2, 2.2, 2.2, '#4cb85a', 0.4, 6.4, 0.2, plant);
const lampG = group(room, 12.5, 0, -8); box(1.6, 0.4, 1.6, '#3b4252', 0, 0.2, 0, lampG); box(0.3, 8, 0.3, '#3b4252', 0, 4.2, 0, lampG);
const shadeMat = new THREE.MeshLambertMaterial({ color: '#fff0c8', emissive: '#000000' }); box(2.8, 2.2, 2.8, shadeMat, 0, 9, 0, lampG);
// frames on the wall
box(4, 3, 0.2, '#ffffff', -10, 12, -10.4, room, false); box(3.4, 2.4, 0.22, '#9fd8e8', -10, 12, -10.38, room, false);
box(3, 4, 0.2, '#ffffff', 11, 13, -10.4, room, false); box(2.4, 3.4, 0.22, '#f4a3a8', 11, 13, -10.38, room, false);

// the family
const kid = makePerson({ skin: '#c68642', shirt: '#20a39e', pants: '#2c3e50', hair: '#2b1a12', hairStyle: 'spiky', scale: 0.78, shoes: '#ffd43b' });
const sis = makePerson({ skin: '#8d5a3b', shirt: '#ffd43b', pants: '#9b7be8', hair: '#1d1210', hairStyle: 'buns', scale: 0.66, star: true, shoes: '#ff8b8b' });
const dad = makePerson({ skin: '#8d5a3b', shirt: '#3fae5a', pants: '#34495e', hair: '#1d1210', hairStyle: 'short' });
const mom = makePerson({ skin: '#8d5a3b', shirt: '#e4572e', pants: '#4a3b6b', hair: '#1d1210', hairStyle: 'long' });
const fox = makeFox();
[kid, sis, dad, mom].forEach(p => room.add(p.root)); room.add(fox.root);

// phone (and the hand that holds it), remote
const phone = group(room);
box(2.1, 4.3, 0.25, '#1c2030', 0, 0, 0, phone);
const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.9), new THREE.MeshBasicMaterial({ map: phoneTex, toneMapped: false })); phoneScreen.position.z = 0.13; phone.add(phoneScreen);
const hand = group(phone); box(2.5, 1.4, 1.2, '#c68642', 0, -1.9, -0.45, hand); box(0.6, 1.4, 0.6, '#c68642', 1.3, -0.8, -0.2, hand); box(0.6, 1.2, 0.6, '#c68642', -1.3, -0.9, -0.2, hand);
const finger = group(room); box(0.34, 0.34, 1.6, '#c68642', 0, 0, 0.8, finger); box(1.1, 0.8, 1.2, '#c68642', 0.15, -0.2, 2, finger);
const remote = group(room);
box(1.1, 0.35, 3.6, '#2b2f3a', 0, 0, 0, remote);
const rButtons = [];
const BCOL = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444'];
BCOL.forEach((c, i) => { const b = box(0.38, 0.18, 0.38, c, (i % 2 ? 0.24 : -0.24), 0.22, -0.7 + Math.floor(i / 2) * 0.55, remote, false); rButtons.push(b); });
box(0.5, 0.2, 0.5, '#ffffff', 0, 0.22, 0.6, remote, false);
const remoteHand = group(remote); box(1.3, 0.8, 1.5, '#c68642', 0, -0.5, 1.05, remoteHand); box(0.4, 0.4, 0.9, '#c68642', -0.62, 0.05, 0.6, remoteHand);

// sparkles and debris: a pool of sprites and boxes placed again every frame
const sprites = [];
function spritePool(scene, n) { const a = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; scene.add(s); a.push(s); } return a; }
const sparkRoom = spritePool(room, 60), sparkTown = spritePool(town, 60);
const rays = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: raysTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
room.add(rays);
const debris = []; { const r = rand(77); for (let i = 0; i < 40; i++) debris.push(box(1 + r() * 1.5, 0.6 + r(), 1 + r() * 1.5, ['#c2453c', '#a8372f', '#7a4a2b', '#f6c85f'][i % 4], 0, -50, 0, town)); }
const roomDebris = []; { for (let i = 0; i < 24; i++) roomDebris.push(box(1.2, 0.5, 1.2, i % 2 ? '#fff7ea' : '#e8dcc6', 0, -50, 0, room)); }
const trail = spritePool(town, 30);

function burst(pool, center, k, { n = 24, radius = 6, size = 1.6, seed: sd = 1, up = 0 } = {}) {
  const r = rand(sd);
  for (let i = 0; i < pool.length; i++) {
    const s = pool[i]; if (i >= n || k < 0 || k > 1) { s.visible = false; continue; }
    const a = r() * Math.PI * 2, b = (r() - 0.3) * Math.PI, sp = 0.4 + r() * 0.6;
    const d = easeOut(k) * radius * sp;
    s.visible = true; s.position.set(center.x + Math.cos(a) * Math.cos(b) * d, center.y + Math.sin(b) * d + up * k, center.z + Math.sin(a) * Math.cos(b) * d);
    const sc = size * (0.6 + r() * 0.8) * (1 - easeIn(k)); s.scale.set(sc, sc, 1); s.material.opacity = 1;
  }
}
function hidePool(pool) { pool.forEach(s => { s.visible = false; }); }

// ---------------------------------------------------------------- shots
const shots = S.shots.map(([name, t], i) => ({ name, start: i === 0 ? 0 : t + OFF, end: i + 1 < S.shots.length ? S.shots[i + 1][1] + OFF : S.duration }));
const word = (shot, n) => { // the start of the n-th word of a shot (its time in the film)
  const sh = shots.find(s => s.name === shot); const i = S.words.findIndex(w => w[1] + OFF >= sh.start - 0.01); return S.words[Math.min(S.words.length - 1, i + n)][1] + OFF;
};
let scene = room, shake = 0;
const $ = s => document.querySelector(s);

function setCam(pos, look, fov = 50) { camera.position.copy(pos); camera.lookAt(look); camera.fov = fov; camera.updateProjectionMatrix(); }
function camMove(from, to, lookA, lookB, k, fov = 50) { const e = ease(k); setCam(lerpV(from, to, e), lerpV(lookA, lookB, e), fov); }

function resetRoom({ evening = false, dim = 0 } = {}) {
  scene = room;
  [kid, sis, dad, mom].forEach(p => { p.root.visible = false; }); fox.root.visible = false; fox.hat.visible = true;
  phone.visible = false; finger.visible = false; remote.visible = false; rays.visible = false; hidePool(sparkRoom);
  roomDebris.forEach(b => { b.position.y = -50; }); ceiling.visible = true;
  screen.visible = true; screen.scale.set(1, 1, 1); screenGlowMat.opacity = 0; screenMat.map = TEX.exo; screenMat.color.set('#ffffff');
  tvButton.scale.set(1, 1, 1);
  const e = evening ? 1 : 0;
  rHemi.intensity = 1.7 - e * 0.7 - dim * 1.1; rSun.intensity = 1.5 - e * 1.3 - dim * 1.3;
  rHemi.color.set(evening ? '#c9c4ff' : '#fff6e8');
  lamp.intensity = evening ? 260 : 0; tvLight.intensity = evening ? 160 : 0; shadeMat.emissive.set(evening ? '#ffc46b' : '#000000');
  winMat.color.set(evening || dim ? '#1e2a5a' : '#9fdcff');
  room.background.set(evening || dim ? '#5b4a6b' : '#f3d9b1');
}
function resetTown({ windowsOn = 1 } = {}) {
  scene = town; hidePool(sparkTown); hidePool(trail);
  crowd.forEach(p => { p.root.visible = false; }); fox.root.visible = false;
  debris.forEach(b => { b.position.y = -50; }); home.roof.visible = true;
  windows.forEach(w => w.mats.forEach(m => { m.emissive.set(windowsOn ? '#7fd0ff' : '#000000'); m.color.set(windowsOn ? '#bfe9ff' : '#3e5878'); }));
  bigScreenMat.map = TEX.exo;
  if (fox.root.parent !== room) room.add(fox.root);
}
function foxTo(sc) { if (fox.root.parent !== sc) sc.add(fox.root); }
// the fox talks (its own line) when the voice is inside a word of its line
function talk(t, from, to) {
  if (t < from || t > to) return 0;
  const w = S.words.find(w => t >= w[1] + OFF && t <= w[2] + OFF);
  return w ? 0.5 + 0.5 * Math.abs(Math.sin((t - w[1]) * 18)) : 0;
}
const idle = (t, ph = 0) => Math.sin(t * 2.4 + ph) * 0.06;

const SHOT = {
  town(t, u, d) {
    resetTown(); sunAt(10, 0, -20);
    crowd.slice(0, 6).forEach((p, i) => pose(p, { x: -8 + i * 4, z: -24 + (i % 2) * 5, ry: Math.PI * (i % 2 ? 0.9 : 1.1), legs: Math.sin(t * 7 + i) * 0.4, armL: .1, armR: .1 }));
    crowd.slice(0, 6).forEach((p, i) => { p.root.rotation.y = Math.PI + (i - 2.5) * 0.15; p.root.position.z = -22 + (i % 2) * 4; });
    camMove(V3(4, 11, -12), V3(-16, 26, 22), V3(10, 12, -38), V3(6, 8, -30), u / d, 50);
  },
  classroom(t, u, d) {
    resetRoom(); pose(kid, { x: 0, z: 2.5, ry: Math.PI, sit: true, nod: -0.08, armL: 0.25, armR: 0.25 });
    pose(sis, { x: -3.2, z: 3.4, ry: Math.PI * 0.95, sit: true, armL: 0.3, armR: 0.3 + Math.max(0, Math.sin(t * 6)) * 0.3 });
    camMove(V3(2.5, 7, 13.5), V3(1.2, 6.6, 9.5), V3(0, 6, -9), V3(0, 6.8, -9), u / d);
  },
  clock(t, u, d) {
    resetTown({ windowsOn: 0 }); sunAt(-14, 0, -32);
    const tick = word('clock', 4);                                 // "huit" / "eight"
    const min = t < tick ? 59 * 0 + 58.5 + clamp((t - shots.find(s => s.name === 'clock').start) / (tick - shots.find(s => s.name === 'clock').start)) * 1.4 : 60;
    clockTex.redraw(min >= 60 ? 0 : min);
    const k = clamp((t - tick) / 0.4), bump = Math.sin(k * Math.PI) * 0.15;
    clockFace.scale.setScalar(1 + bump);
    shake = t > tick && t < tick + 0.35 ? 0.15 : 0;
    camMove(V3(-8, 13, -12), V3(-11, 15.5, -21), V3(-14, 17, -29), V3(-14, 17, -29), u / d, 46);
  },
  tvsOn(t, u, d) {
    resetTown({ windowsOn: 0 }); sunAt(-40, 0, -10);
    const camX = lerp(-118, -40, ease(u / d));
    windows.forEach(w => { const on = t > shots.find(s => s.name === 'tvsOn').start + 0.15 + (w.x - (-130)) * 0.012;
      w.mats.forEach(m => { m.emissive.set(on ? '#6fc8ff' : '#000000'); m.color.set(on ? '#cfefff' : '#3e5878'); }); });
    setCam(V3(camX, 10, 12), V3(camX + 24, 5, -14), 60);
  },
  foxOut(t, u, d) {
    resetRoom(); foxTo(room);
    const t0 = word('foxOut', 2);                                  // "renard" / "fox"
    const k = clamp((t - t0 + 0.25) / 0.75); fox.hat.visible = false;
    screenGlowMat.opacity = clamp((t - t0 + 0.9) / 0.5) * (1 - clamp((t - t0 - 0.2) / 0.6)) * 0.85;
    pose(kid, { x: -4.5, z: 3.5, ry: Math.PI * 0.85, sit: true, lean: k > 0.3 ? -0.25 : 0, armL: k > 0.3 ? 1.2 : .25, armR: k > 0.3 ? 1.2 : .25, face: k > 0.3 ? 'wow' : 'smile', look: -0.2 });
    if (k > 0) {
      const p = lerpV([0, 6.2, -8.6], [1.5, 0, -2], easeOut(k));
      p.y += Math.sin(k * Math.PI) * 5;
      foxPose(fox, { x: p.x, y: p.y, z: p.z, scale: lerp(0.25, 1, easeOut(k)), spin: (1 - easeOut(k)) * Math.PI * 2, armL: 2.4, armR: 2.4, face: 'happy', legs: k < 1 ? 0.6 : 0, crouch: k >= 1 ? Math.max(0, 0.6 - (t - t0 - 0.5) * 3) : 0 });
    }
    burst(sparkRoom, V3(-1.5, 3.5, -3), (t - t0 - 0.35) / 0.9, { n: 40, radius: 9, size: 2, seed: 4 });
    camMove(V3(9, 4.2, 12), V3(7, 4, 9.5), V3(-1, 4.5, -4), V3(-1.5, 4, -3), u / d, 55);
  },
  foxHi(t, u, d) {
    resetRoom(); foxTo(room);
    const hatAt = word('foxHi', LANG === 'fr' ? 6 : 5);              // "maître" / "teacher"
    const hk = clamp((t - hatAt + 0.1) / 0.35);
    fox.hat.visible = hk > 0; fox.hat.scale.setScalar(back(hk));
    foxPose(fox, { x: 0, z: -1, ry: -0.15, armR: 2.5 + Math.sin(t * 10) * 0.35, armL: 0.2, face: hk > 0 ? 'happy' : 'smile', nod: idle(t) * 0.5, tail: Math.sin(t * 5) * 0.4 });
    burst(sparkRoom, V3(0.3, 7.8, -1), (t - hatAt) / 0.7, { n: 20, radius: 3.5, size: 0.9, seed: 8 });
    camMove(V3(1.6, 5.4, 9.5), V3(0.6, 5.2, 7.2), V3(0, 4.6, -1), V3(0, 4.7, -1), u / d, 46);
  },
  lesson(t, u, d) {
    resetRoom(); foxTo(room); screenMat.map = TEX.lesson;
    foxPose(fox, { x: -5.6, z: -4.6, ry: 0.6, armR: 1.6 + Math.sin(t * 4) * 0.15, fwdR: 0.6, armL: .15, face: 'smile', look: -0.3 });
    pose(kid, { x: 0.5, z: 3, ry: Math.PI, sit: true, armL: .25, armR: .25 });
    pose(sis, { x: -2.8, z: 3.6, ry: Math.PI * 0.97, sit: true, armL: .3, armR: .3 });
    camMove(V3(4, 6.4, 11), V3(3, 6.8, 8.5), V3(-2, 6.6, -8), V3(-2, 7, -8), u / d);
  },
  remote(t, u, d) {
    resetRoom(); screenMat.map = TEX.exo;
    pose(kid, { x: 0.5, z: 3, ry: Math.PI, sit: true, armL: .25, armR: .25 });
    const press = word('remote', LANG === 'fr' ? 6 : 5);              // "télécommande" / "remote"
    remote.visible = true; remote.position.set(1.5, 4.7, 6.6); remote.rotation.set(0.95, 0.25, 0); remoteHand.visible = true;
    rButtons.forEach((b, i) => { const k = i === 0 ? clamp(1 - Math.abs(t - press - 0.08) / 0.15) : 0; b.position.y = 0.22 - k * 0.12; b.material = mat(BCOL[i], k > 0 ? { emissive: '#555555' } : undefined); });
    remoteHand.position.y = 0;
    screenGlowMat.opacity = clamp(1 - Math.abs(t - press - 0.15) / 0.25) * 0.35;
    burst(sparkRoom, V3(-3.5, 7, -8.4), (t - press - 0.05) / 0.7, { n: 18, radius: 3, size: 1, seed: 12 });
    camMove(V3(2.2, 6.8, 11), V3(2, 6.7, 10.2), V3(0.4, 4.4, -8), V3(0.4, 4.7, -8), u / d, 56);
  },
  glow(t, u, d) {
    resetRoom({ dim: 0.75 });
    phone.visible = true; phone.position.set(-8.5, 2.35, 4); phone.rotation.set(-Math.PI / 2, 0, 0.4);
    const k = clamp(u / d), on = word('glow', LANG === 'fr' ? 3 : 3);   // "mon téléphone" / "my phone"
    const g = clamp((t - on + 0.2) / 0.8);
    phoneTex.redraw(g > 0 ? 'glow' : 'off');
    phone.position.x += g > 0 ? Math.sin(t * 70) * 0.05 : 0;
    rays.visible = g > 0; rays.position.set(-8.5, 2.6, 4); rays.rotation.set(-Math.PI / 2, 0, t * 0.8); rays.scale.setScalar(0.3 + g * 1.2);
    rays.material.opacity = g;
    burst(sparkRoom, V3(-8.5, 3, 4), ((t - on) % 1.2) / 1.2, { n: g > 0 ? 14 : 0, radius: 3, size: 0.7, seed: 3, up: 3 });
    camMove(V3(-2, 8.5, 13), V3(-6.4, 5.2, 7.6), V3(-8.5, 2.4, 4), V3(-8.5, 2.4, 4), k, 46);
  },
  scan(t, u, d) {
    resetRoom(); screenMat.map = TEX.qr;
    const k = clamp(u / d), done = word('scan', LANG === 'fr' ? 4 : 4);
    phone.visible = true; phone.position.set(0.3, 5.2, 2.5); phone.rotation.set(0.05, 0.06, -0.04);
    phoneTex.redraw('camera', t > done ? 1 : 0, t);
    camMove(V3(0.6, 6.2, 8.8), V3(0.5, 6, 7.4), V3(0, 6.3, -9), V3(0, 6.3, -9), k, 50);
  },
  slate(t, u, d) {
    resetRoom();
    const k = clamp(u / 0.6);
    phone.visible = true; phone.position.set(0, 5.6, 3); phone.rotation.set(0, (1 - easeOut(k)) * Math.PI * 2, 0); phone.scale.setScalar(1);
    phoneTex.redraw(k > 0.5 ? 'slate' : 'camera', k > 0.5 ? 0 : 1, t);
    burst(sparkRoom, V3(0, 5.6, 3), (u - 0.2) / 0.9, { n: 30, radius: 4.5, size: 1, seed: 21 });
    camMove(V3(0, 5.8, 9.2), V3(0, 5.7, 8.4), V3(0, 5.6, 3), V3(0, 5.6, 3), u / d, 46);
  },
  trace(t, u, d) {
    resetRoom();
    phone.visible = true; phone.position.set(0, 5.6, 3); phone.rotation.set(-0.2, 0, 0);
    const p = clamp((u - 0.15) / Math.min(1.3, d * 0.75));
    phoneTex.redraw('slate', p, t);
    // the fingertip follows the line of the L
    const a = clamp(p / 0.7), b = clamp((p - 0.7) / 0.3);
    const sx = (155 + 120 * b) / 400, sy = (b > 0 ? 595 : 225 + 370 * a) / 820;
    finger.visible = p < 1;
    const local = V3((sx - 0.5) * 1.9, (0.5 - sy) * 3.9, 0.3); phone.localToWorld(local);
    finger.position.copy(local); finger.lookAt(local.clone().add(V3(0.5, -0.9, 0.6)));
    burst(sparkRoom, V3(0.5, 6.3, 3.2), (u - 0.15 - Math.min(1.3, d * 0.75)) / 0.8, { n: 20, radius: 3, size: 0.9, seed: 31 });
    camMove(V3(0, 6.6, 7.6), V3(0, 6.5, 7.1), V3(0, 5.6, 3), V3(0, 5.6, 3), u / d, 44);
  },
  jump(t, u, d) {
    resetRoom(); foxTo(room);
    const up = word('jump', LANG === 'fr' ? 4 : 4);                  // "sauté" / "jumped"
    const k = clamp((t - up) / 0.9);
    const crouch = t < up ? clamp((t - shots.find(s => s.name === 'jump').start) / 0.3) : Math.max(0, 1 - (t - up) * 10);
    foxPose(fox, { x: 1, y: easeIn(k) * 26, z: 0, ry: 0.2, crouch, armL: k > 0 ? 2.8 : 0.5, armR: k > 0 ? 2.8 : 0.5, face: k > 0 ? 'happy' : 'smile', legs: 0 });
    pose(kid, { x: -3.5, z: 4, ry: Math.PI * 0.85, sit: true, face: k > 0.2 ? 'wow' : 'smile', nod: -k * 0.6, armL: 1 + k, armR: 1 + k });
    const look = V3(0.5, lerp(4.5, 15, easeOut(k)), 0);
    setCam(V3(5, 3, 8), look, 62);
    // pieces of ceiling, once the fox goes through
    const kc = clamp((t - up - 0.55) / 0.8);
    roomDebris.forEach((b, i) => { if (kc <= 0) return; const r = rand(i + 5); b.position.set(1 + (r() - .5) * 8 * kc, 18 - kc * kc * 12 + r() * 2, (r() - .5) * 6 * kc); b.rotation.set(kc * 5 * r(), kc * 4, 0); });
    shake = kc > 0 && kc < 0.4 ? 0.3 : 0;
  },
  roof(t, u, d) {
    resetTown(); sunAt(40, 0, -30); foxTo(town);
    const t0 = shots.find(s => s.name === 'roof').start + 0.1, k = clamp((t - t0) / 1.6);
    home.roof.visible = false;
    debris.forEach((b, i) => { const r = rand(i + 9); const a = r() * Math.PI * 2, sp = 6 + r() * 10;
      b.position.set(40 + Math.cos(a) * sp * k, home.h + 2 + (14 * k - 14 * k * k) * (0.6 + r()) + r() * 2, -30 + Math.sin(a) * sp * k);
      b.rotation.set(k * 6 * r(), k * 4 * r(), k * 3); });
    foxPose(fox, { x: 40, y: home.h + 2 + easeOut(k) * 40, z: -30, ry: 0.3, armL: 2.8, armR: 2.8, face: 'happy', scale: 1.4 });
    trail.forEach((s, i) => { const kk = k - i * 0.025; if (kk < 0) { s.visible = false; return; } s.visible = true; s.position.set(40 + Math.sin(i) * 0.6, home.h + 2 + easeOut(kk) * 40, -30); const sc = 3 * (1 - i / trail.length); s.scale.set(sc, sc, 1); });
    shake = u < 0.5 ? 0.45 * (1 - u / 0.5) : 0;
    setCam(V3(22, 4, 2), V3(40, lerp(14, 26, ease(u / d)), -30), 62);
  },
  townSees(t, u, d) {
    resetTown(); sunAt(0, 0, -26); foxTo(town);
    crowd.forEach((p, i) => { const r = rand(i + 40); pose(p, { x: -12 + (i % 6) * 5 + r() * 1.5, z: -16 - Math.floor(i / 6) * 6 - r() * 2, ry: Math.PI + (r() - 0.5) * 0.4,
      nod: -0.5, face: i % 2 ? 'wow' : 'o', armL: 2.2 + Math.sin(t * 8 + i) * 0.4, armR: i % 3 ? 2.6 : 0.3, hop: Math.abs(Math.sin(t * 6 + i)) * 0.4 }); });
    crowd.forEach(p => { p.root.rotation.y = 0; });
    const fy = 34 + u * 6;
    foxPose(fox, { x: 6, y: fy, z: -60, armL: 2.8, armR: 2.8, face: 'happy', scale: 1.8, spin: 0.2 });
    trail.forEach((s, i) => { s.visible = true; s.position.set(6 + Math.sin(i * 1.3) * 1.2, fy - 3 - i * 1.6, -60); const sc = 4 * (1 - i / trail.length); s.scale.set(sc, sc, 1); });
    camMove(V3(-2, 2.2, 4), V3(-1, 2.2, 1), V3(2, 16, -40), V3(3, 22, -46), u / d, 60);
  },
  evening(t, u, d) {
    resetRoom({ evening: true }); screenMat.map = TEX.parents;
    pose(dad, { x: -2.2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: .2, armR: .2, face: 'neutral' });
    pose(mom, { x: 2.2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: .2, armR: .2, face: 'neutral' });
    camMove(V3(7, 9, -4), V3(5, 8.4, -2), V3(0, 5.8, 9.3), V3(0, 6, 9.3), u / d, 56); screenGlowMat.opacity = 0;
  },
  noAds(t, u, d) {
    resetRoom({ evening: true }); screenMat.map = TEX.parents;
    pose(dad, { x: -2.2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: .2, armR: .2 });
    pose(mom, { x: 2.2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: .2, armR: .2 });
    camMove(V3(1, 8, 8), V3(0.6, 7.9, 5), V3(0, 7.6, -9), V3(0, 7.7, -9), u / d, 50);
  },
  smile(t, u, d) {
    resetRoom({ evening: true });
    const k = clamp(u / 0.35);
    pose(dad, { x: -2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: .2, armR: 1.3 * k, face: k > 0.5 ? 'happy' : 'neutral', look: 0.25 * k });
    pose(mom, { x: 2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: 1.3 * k, armR: .2, face: k > 0.5 ? 'happy' : 'neutral', look: -0.25 * k });
    burst(sparkRoom, V3(0, 9.5, 9), (u - 0.2) / 1.2, { n: 14, radius: 4, size: 1.2, seed: 50, up: 3 });
    camMove(V3(0, 7.6, -3.5), V3(0, 7.5, -1.8), V3(0, 6.6, 9), V3(0, 6.7, 9), u / d, 50);
  },
  want(t, u, d) {
    resetRoom({ evening: true }); screenMat.map = TEX.exo;
    pose(kid, { x: 0, z: 4, ry: Math.PI, face: 'plead', armL: 0.3, armR: 0.3, fwdL: 1.6, fwdR: 1.6, hop: Math.abs(Math.sin(t * 7)) * 0.25 });
    remote.visible = true; remote.position.set(0.3, 2.7, 2.4); remote.rotation.set(-0.35, 0.5, 0); remoteHand.visible = false;
    camMove(V3(1.4, 4.4, -4.2), V3(1, 4.3, -3), V3(0, 3.6, 4), V3(0, 3.7, 4), u / d, 50);
  },
  off(t, u, d) {
    resetRoom({ evening: true }); foxTo(room); remoteHand.visible = true;
    const press = word('off', LANG === 'fr' ? 4 : 4);                 // "éteint" / "turned"
    const k = clamp((t - press) / 0.35);
    foxPose(fox, { x: 6.8, z: -5.5, ry: -0.6, armR: 0.3, armL: 1.4, fwdL: t < press + 0.2 ? 1.1 : 0.4, face: 'wink', tail: Math.sin(t * 5) * 0.3 });
    tvButton.scale.set(1, 1, t > press && t < press + 0.2 ? 0.4 : 1);
    if (k > 0) { screen.scale.set(Math.max(0.002, 1 - clamp((k - 0.5) / 0.5)), Math.max(0.01, 1 - clamp(k / 0.5)), 1); screenGlowMat.opacity = k < 1 ? 0.8 : 0; }
    screen.visible = k < 1;
    pose(kid, { x: -2.5, z: 3, ry: Math.PI * 1.15, face: k > 0.5 ? 'o' : 'plead', armL: 0.3, armR: 0.3, fwdL: 1.2, fwdR: 1.2 });
    camMove(V3(-4, 7.5, 9), V3(-3.4, 7.3, 7.8), V3(2.5, 6, -7), V3(3, 6, -7), u / d, 56);
  },
  bye(t, u, d) {
    resetRoom({ evening: true }); foxTo(room); screen.visible = false;
    const sh = shots.find(s => s.name === 'bye');
    foxPose(fox, { x: 0, z: -2, ry: 0.1, armR: 2.5 + Math.sin(t * 9) * 0.4, armL: 0.25, face: Math.sin(t * 3) > 0.6 ? 'wink' : 'happy', mouth: talk(t, sh.start - 0.2, sh.end), nod: Math.sin(t * 4) * 0.05, tail: Math.sin(t * 5) * 0.4 });
    camMove(V3(1, 5.8, 8.5), V3(0.6, 5.6, 7.2), V3(0, 4.7, -2), V3(0, 4.8, -2), u / d, 46);
  },
  cta(t, u, d) {
    resetTown(); sunAt(10, 0, -30); foxTo(town); bigScreenMat.map = TEX.home;
    foxPose(fox, { x: 10, y: Math.abs(Math.sin(t * 6)) * 1.2, z: -28, armL: 2.4 + Math.sin(t * 12) * .3, armR: 2.4 - Math.sin(t * 12) * .3, face: 'happy', scale: 1.5, legs: Math.sin(t * 12) * 0.3, tail: Math.sin(t * 8) * 0.5 });
    crowd.slice(0, 8).forEach((p, i) => pose(p, { x: -4 + (i % 4) * 5.5 + (i > 3 ? 2.5 : 0), z: -16 + (i > 3 ? -3 : 0), ry: Math.PI + (i - 3.5) * 0.08, face: 'happy', armL: 2.5, armR: 2.5, hop: Math.abs(Math.sin(t * 6 + i)) * 0.6 }));
    crowd.slice(0, 8).forEach(p => { p.root.rotation.y = Math.PI; });
    camMove(V3(10, 9, 14), V3(10, 8.5, 11), V3(10, 11, -36), V3(10, 11, -36), u / d, 56);
  },
};

// ---------------------------------------------------------------- captions and overlays
const capEl = $('#cap');
let capShown = -2;
function captions(t) {
  const vt = t - OFF;
  let ci = -1;
  for (let i = 0; i < S.chunks.length; i++) { const c = S.chunks[i], next = S.chunks[i + 1]; if (vt >= c.start - 0.04 && vt < (next ? next.start - 0.04 : c.end + 0.6)) ci = i; }
  if (shotAt(t).name === 'cta') ci = -1;                          // the end card speaks for itself
  if (ci !== capShown) {
    capShown = ci;
    capEl.innerHTML = ci < 0 ? '' : S.chunks[ci].words.map(([w, k]) => k ? `<span class="k">${w}</span>` : w).join(' ');
  }
  if (ci >= 0) { const k = clamp((vt - S.chunks[ci].start + 0.04) / 0.12); capEl.style.transform = `scale(${lerp(1.18, 1, easeOut(k))}) rotate(${(ci % 2 ? 1 : -1) * 1.2}deg)`; }
}
function shotAt(t) { return shots.find((s, i) => t < s.end || i === shots.length - 1); }

function overlays(t, sh) {
  const u = t - sh.start;
  const ti = shots[1].start;                                       // the title, until the voice says it
  $('#title').style.opacity = t < ti ? 1 : 0; $('#title').style.transform = `scale(${1 + 0.03 * Math.sin(t * 5)})`;
  $('#vignette').style.opacity = sh.name === 'glow' ? clamp(u / 0.4) : 0;
  // a white flash on a few cuts
  const flashCuts = ['foxOut', 'slate', 'roof', 'cta'].map(n => shots.find(s => s.name === n).start);
  let f = 0; for (const c of flashCuts) if (t >= c && t < c + 0.25) f = 0.7 * (1 - (t - c) / 0.25);
  if (sh.name === 'foxOut') { const t0 = word('foxOut', 2); if (t > t0 - 0.2 && t < t0 + 0.15) f = Math.max(f, 0.6 * (1 - Math.abs(t - t0) / 0.2)); }
  $('#flash').style.opacity = f;
  const na = shots.find(s => s.name === 'noAds');
  const st = (el, at) => { const k = clamp((t - at) / 0.3); el.style.opacity = sh.name === 'noAds' && k > 0 ? 1 : 0; el.style.transform = `translateX(-50%) scale(${back(k)}) rotate(${el.id === 'st1' ? -4 : 3}deg)`; };
  st($('#st1'), na.start + 0.05); st($('#st2'), word('noAds', 2));
  const e = sh.name === 'cta' ? clamp(u / 0.35) : 0;
  $('#end').style.opacity = e; $('#cta').style.transform = `scale(${e > 0 ? back(clamp((u - 0.4) / 0.4)) * (1 + 0.04 * Math.sin(Math.max(0, u - 1) * 6)) : 0})`;
}

// ---------------------------------------------------------------- render
window.DURATION = S.duration;
window.renderAt = (t) => {
  const sh = shotAt(t); shake = 0;
  SHOT[sh.name](t, t - sh.start, sh.end - sh.start);
  clouds.forEach((c, i) => { c.position.x = ((i * 47 + t * 1.5) % 360) - 180; });
  if (shake) { const r = rand(Math.floor(t * 60)); camera.position.x += (r() - .5) * shake * 2; camera.position.y += (r() - .5) * shake * 2; }
  renderer.render(scene, camera);
  captions(t); overlays(t, sh);
};
window.ready = Promise.all([document.fonts.ready, ...loads]).then(() => {
  TEX.qr.redraw(); phoneTex.redraw(); window.renderAt(0); return true;
});
// the thumbnail: one frame with the title on it, no captions, inside TikTok's 3:4 grid crop
function coverShot() {
  resetRoom(); foxTo(room); screenMat.map = TEX.exo; screenGlowMat.opacity = 0.25; fox.hat.visible = true;
  foxPose(fox, { x: 0.6, y: 3.2, z: -3.2, ry: -0.1, armL: 2.5, armR: 2.5, fwdL: 0.3, fwdR: 0.3, face: 'happy', legs: 0.5, spin: -0.12, tail: 0.4 });
  pose(kid, { x: -5.2, z: 4.5, ry: Math.PI * 0.82, sit: true, face: 'wow', armL: 1.3, armR: 1.3, lean: -0.2 });
  pose(sis, { x: 5.6, z: 4.8, ry: Math.PI * 1.2, sit: true, face: 'o', armL: 2.2, armR: 2.2, lean: -0.15 });
  burst(sparkRoom, V3(0.6, 6, -4), 0.45, { n: 28, radius: 12, size: 1.3, seed: 4 });
  setCam(V3(0, 7.2, 17), V3(0, 6.4, -4), 50);
  renderer.render(room, camera);
}
window.thumb = (t) => {
  window.renderAt(t); if (t < 0) coverShot();
  $('#cap').innerHTML = ''; $('#vignette').style.opacity = 0; $('#flash').style.opacity = 0;
  Object.assign($('#title').style, { opacity: 1, transform: 'none', top: '300px', fontSize: '122px' });
};
if (location.hash.includes('play')) window.ready.then(() => { const t0 = performance.now(); const loop = () => { window.renderAt(((performance.now() - t0) / 1000) % S.duration); requestAnimationFrame(loop); }; loop(); });
