// The series in 3D (three.js): the fox of Petits Savants looks for ten letters in ten cities, one episode per city.
// The same scenes as the story film (story.js), dressed for each city, with the letters collected so far on top.
// window.renderAt(seconds) draws one frame and depends only on the time, so frames can be rendered in any order.
import * as THREE from 'three';
import { CITY, ORDER, FLAG } from './city.js';

const S = window.STORY, EP = S.ep, LANG = S.lang, OFF = S.off, FR = LANG === 'fr';
const C = CITY[EP.cityId];
const STR = {
  fr: { title: `${EP.n === 10 ? 'Dernier épisode' : 'Épisode ' + EP.n}<br><span class="k">${EP.city.toUpperCase()}</span> ${FLAG[EP.cityId]}`,
        sub: 'Le message secret du renard', badge: `Épisode ${EP.n}/10`, noAds: 'Zéro pub', noData: 'Aucune donnée collectée',
        tagline: "L'école à la maison, sur la télé", cta: 'Télécharger sur Google Play', ctaSub: 'Pour Android TV · Gratuit pour commencer',
        scan: 'Scanne avec ton téléphone', trace: `Trace la lettre « ${EP.letter} »`, nextStop: 'Prochaine étape',
        next: EP.next ? `Épisode ${EP.n + 1} : ${EP.next} →` : 'Vous êtes tous des SUPERSTARS ⭐' },
  en: { title: `${EP.n === 10 ? 'Final episode' : 'Episode ' + EP.n}<br><span class="k">${EP.city.toUpperCase()}</span> ${FLAG[EP.cityId]}`,
        sub: "The fox's secret message", badge: `Episode ${EP.n}/10`, noAds: 'Zero ads', noData: 'No data collected',
        tagline: 'School at home, on the TV', cta: 'Download on Google Play', ctaSub: 'For Android TV · Free to start',
        scan: 'Scan with your phone', trace: `Trace the letter “${EP.letter}”`, nextStop: 'Next stop',
        next: EP.next ? `Episode ${EP.n + 1}: ${EP.next} →` : "You're all SUPERSTARS ⭐" },
}[LANG];
document.querySelectorAll('[data-s]').forEach(el => { el.innerHTML = STR[el.dataset.s]; });
document.documentElement.lang = LANG;
const SHOTS_DIR = FR ? '../../img/' : '../img-en/';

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
const waxMats = new Map();
function waxMat([a, b, c]) {           // a printed fabric (wax) for shirts
  const key = a + b + c;
  if (!waxMats.has(key)) waxMats.set(key, new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, (g) => {
    g.fillStyle = a; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * 32 + (j % 2) * 16 + 8, y = j * 32 + 16;
      g.fillStyle = b; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    }
  }) }));
  return waxMats.get(key);
}
function makePerson(o) {
  const root = group(), body = group(root);
  const P = { root, body, o };
  const shirt = o.wax ? waxMat(o.wax) : o.shirt;
  P.legL = group(body, -0.52, 2, 0); box(0.95, 2, 0.95, o.pants, 0, -1, 0, P.legL); box(0.98, 0.45, 1.1, o.shoes || '#f4f4f4', 0, -1.8, 0.07, P.legL);
  P.legR = group(body, 0.52, 2, 0); box(0.95, 2, 0.95, o.pants, 0, -1, 0, P.legR); box(0.98, 0.45, 1.1, o.shoes || '#f4f4f4', 0, -1.8, 0.07, P.legR);
  P.torso = group(body, 0, 2, 0);
  box(2.05, 2.05, 1.05, shirt, 0, 1.02, 0, P.torso);
  if (o.star) box(0.6, 0.6, 0.08, '#fff3a0', 0, 1.15, 0.55, P.torso);
  P.armL = group(P.torso, -1.5, 1.85, 0); box(0.92, 2, 0.92, shirt, 0, -0.8, 0, P.armL); box(0.8, 0.5, 0.8, o.skin, 0, -1.95, 0, P.armL);
  P.armR = group(P.torso, 1.5, 1.85, 0); box(0.92, 2, 0.92, shirt, 0, -0.8, 0, P.armR); box(0.8, 0.5, 0.8, o.skin, 0, -1.95, 0, P.armR);
  P.head = group(P.torso, 0, 2.05, 0);
  box(1.75, 1.75, 1.75, o.skin, 0, 0.9, 0, P.head);
  P.face = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: FACES.smile, transparent: true }));
  P.face.position.set(0, 0.9, 0.885); P.head.add(P.face);
  const hc = o.hair, H = P.head;
  switch (o.hairStyle) {
    case 'spiky':
      box(1.85, 0.5, 1.85, hc, 0, 1.9, 0, H); box(1.85, 0.6, 0.4, hc, 0, 1.55, -0.75, H);
      for (let i = 0; i < 4; i++) { const s = box(0.5, 0.6, 0.5, hc, -0.6 + i * 0.4, 2.25, 0.3 - (i % 2) * 0.5, H); s.rotation.z = (i - 1.5) * 0.25; }
      box(1.85, 0.35, 0.3, hc, 0, 1.65, 0.85, H); break;
    case 'buns':
      box(1.85, 0.45, 1.85, hc, 0, 1.88, 0, H); box(1.85, 1.1, 0.35, hc, 0, 1.35, -0.78, H);
      for (const s of [-1, 1]) box(0.75, 0.75, 0.75, hc, s * 0.85, 2.2, -0.1, H); break;
    case 'long':
      box(1.9, 0.45, 1.9, hc, 0, 1.9, 0, H); box(1.95, 2.2, 0.4, hc, 0, 0.75, -0.8, H);
      for (const s of [-1, 1]) box(0.35, 1.9, 1.5, hc, s * 0.95, 0.95, -0.15, H); break;
    case 'bob':
      box(1.95, 0.45, 1.95, hc, 0, 1.9, 0, H); box(1.95, 1.4, 0.4, hc, 0, 1.2, -0.8, H);
      for (const s of [-1, 1]) box(0.35, 1.3, 1.6, hc, s * 0.95, 1.2, -0.1, H);
      box(1.8, 0.35, 0.3, hc, 0, 1.62, 0.85, H); break;
    case 'braids':
      box(1.85, 0.4, 1.85, hc, 0, 1.88, 0, H); box(1.85, 0.7, 0.35, hc, 0, 1.5, -0.77, H);
      for (let i = 0; i < 5; i++) { box(0.26, 1.9, 0.26, hc, -0.6 + i * 0.3, 0.75, -0.95, H); box(0.32, 0.25, 0.32, ['#ffd43b', '#e74c3c', '#2e86de'][i % 3], -0.6 + i * 0.3, -0.25, -0.95, H); } break;
    case 'afro':
      box(2.35, 1.35, 2.2, hc, 0, 2.05, -0.12, H); for (const s of [-1, 1]) box(0.4, 1.3, 1.7, hc, s * 1.05, 1.3, -0.2, H); break;
    case 'none': break;
    default:
      box(1.85, 0.4, 1.85, hc, 0, 1.88, 0, H); box(1.85, 0.7, 0.35, hc, 0, 1.5, -0.77, H);
  }
  const h = o.hat;
  if (h) switch (h.kind) {
    case 'beret': { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.35, 16), mat(h.color)); b.position.set(-0.15, 2.15, 0); b.rotation.z = 0.25; b.castShadow = true; H.add(b); box(0.2, 0.3, 0.2, h.color, -0.2, 2.42, 0, H); break; }
    case 'beanie': box(1.98, 0.85, 1.98, h.color, 0, 2.05, 0, H); box(2.04, 0.38, 2.04, h.color2, 0, 1.68, 0, H); box(0.6, 0.6, 0.6, h.color2, 0, 2.7, 0, H); break;
    case 'cap': box(1.98, 0.5, 1.98, h.color, 0, 1.98, 0, H); box(1.5, 0.16, 1.0, h.color, 0, 1.8, -1.35, H); break;
    case 'bucket': box(1.98, 0.6, 1.98, h.color, 0, 2.0, 0, H); box(2.7, 0.14, 2.7, h.color, 0, 1.72, 0, H); break;
    case 'hijab':
      box(2.05, 0.5, 2.05, h.color, 0, 1.95, 0, H); box(2.05, 2.4, 0.4, h.color, 0, 0.8, -0.85, H);
      for (const s of [-1, 1]) box(0.3, 2.1, 1.95, h.color, s * 1.0, 0.95, -0.02, H);
      box(2.3, 0.6, 1.3, h.color, 0, -0.15, -0.15, H); box(1.9, 0.3, 0.2, h.color, 0, 1.72, 0.9, H); break;
    case 'wrap': box(2.0, 1.1, 2.0, h.color, 0, 2.3, -0.05, H); { const k = box(1.3, 0.6, 0.7, h.color2, 0, 2.85, 0.45, H); k.rotation.x = -0.4; } box(2.04, 0.3, 2.04, h.color2, 0, 1.85, 0, H); break;
    case 'ghutra':
      box(2.05, 0.45, 2.05, '#ffffff', 0, 1.92, 0, H); box(2.15, 2.3, 0.4, '#ffffff', 0, 0.8, -0.85, H);
      for (const s of [-1, 1]) box(0.3, 1.9, 1.85, '#ffffff', s * 1.02, 1.0, -0.05, H);
      box(2.2, 0.2, 2.2, '#151515', 0, 2.08, 0, H); break;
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
// the letters of the slate: strokes in a unit box (x right, y down), traced in order
const GLYPH = {
  S: [{ s: 1, p: [[.86, .14], [.62, .01], [.32, .01], [.1, .17], [.14, .38], [.44, .49], [.74, .57], [.9, .76], [.82, .94], [.56, 1], [.3, .99], [.1, .86]] }],
  U: [{ s: 1, p: [[.14, 0], [.14, .55], [.17, .82], [.32, .97], [.5, 1], [.68, .97], [.83, .82], [.86, .55], [.86, 0]] }],
  P: [{ p: [[.18, 1], [.18, 0]] }, { s: 1, p: [[.18, 0], [.58, 0], [.82, .1], [.86, .26], [.8, .42], [.58, .52], [.18, .52]] }],
  E: [{ p: [[.84, 0], [.18, 0], [.18, 1], [.84, 1]] }, { p: [[.18, .5], [.7, .5]] }],
  R: [{ p: [[.18, 1], [.18, 0]] }, { s: 1, p: [[.18, 0], [.58, 0], [.82, .1], [.86, .26], [.8, .42], [.58, .52], [.18, .52]] }, { p: [[.5, .52], [.86, 1]] }],
  T: [{ p: [[.08, 0], [.92, 0]] }, { p: [[.5, 0], [.5, 1]] }],
  A: [{ p: [[.08, 1], [.5, 0], [.92, 1]] }, { p: [[.26, .62], [.74, .62]] }],
};
const GX = (x) => 95 + x * 210, GY = (y) => 250 + y * 400;
function sampleStroke({ s, p }) {             // smooth strokes go through a Catmull-Rom curve
  const pts = p.map(([x, y]) => [GX(x), GY(y)]);
  if (!s) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < 10; k++) { const u = k / 10, u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3))); }
  }
  out.push(pts[pts.length - 1]); return out;
}
const STROKES = (GLYPH[EP.letter] || GLYPH.S).map(sampleStroke);
const segLen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const GLEN = STROKES.reduce((s, st) => s + st.slice(1).reduce((q, pt, i) => q + segLen(st[i], pt), 0), 0);
// the part of the letter traced at progress p, and where the fingertip is
function glyphAt(p) {
  let left = p * GLEN; const drawn = []; let tip = STROKES[0][0];
  for (const st of STROKES) {
    if (left <= 0) break;
    const line = [st[0]]; tip = st[0];
    for (let i = 1; i < st.length; i++) {
      const l = segLen(st[i - 1], st[i]);
      if (left >= l) { line.push(st[i]); tip = st[i]; left -= l; }
      else { const k = left / l; tip = [lerp(st[i - 1][0], st[i][0], k), lerp(st[i - 1][1], st[i][1], k)]; line.push(tip); left = 0; break; }
    }
    drawn.push(line);
  }
  return { drawn, tip };
}
const pathOf = (g, line) => { g.beginPath(); line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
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
  g.fillStyle = '#1c2340'; g.font = '700 34px Fredoka'; g.textAlign = 'center'; g.fillText(STR.trace, w / 2, 190);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.setLineDash([16, 14]); g.strokeStyle = '#9fb3cc'; g.lineWidth = 9; STROKES.forEach(st => { pathOf(g, st); g.stroke(); }); g.setLineDash([]);
  if (p > 0) { g.strokeStyle = '#1e88e5'; g.lineWidth = 30; glyphAt(p).drawn.forEach(l => { pathOf(g, l); g.stroke(); }); }
  if (p >= 1) { g.fillStyle = '#ffd43b'; g.font = '700 100px Fredoka'; g.fillText('★', 335, 290); g.fillText('★', 65, 740); }
});
// a tile of the secret word: lit (yellow), or a question mark
const tileTexs = {};
function tileTex(ch) {
  if (!tileTexs[ch]) tileTexs[ch] = canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = '#10131c'; rr(g, 6, 6, 244, 244, 46); g.fill();
    g.fillStyle = ch === '?' ? '#8a5cf6' : '#ffd43b'; rr(g, 22, 18, 212, 208, 36); g.fill();
    g.fillStyle = ch === '?' ? '#ffffff' : '#1c2340'; g.font = '700 180px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 128, 132);
  });
  return tileTexs[ch];
}
// the TV when the fox dives in: where he goes next
TEX.next = canvasTex(1280, 720, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#5b3fd6'); gr.addColorStop(1, '#1e88e5'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h / 2); for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -900); g.lineTo(90, -900); g.fill(); } g.restore();
  g.textAlign = 'center'; g.fillStyle = '#ffd43b'; g.font = '700 70px Fredoka'; g.fillText(STR.nextStop, w / 2, 250);
  g.fillStyle = '#fff'; const nt = (EP.next || '').toUpperCase() + ' →'; let fs = 170; do { g.font = `700 ${fs}px Fredoka`; fs -= 6; } while (g.measureText(nt).width > w - 120); g.fillText(nt, w / 2, 450);
});
TEX.stars = canvasTex(1280, 720, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd43b'); gr.addColorStop(1, '#ff8b3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.fillStyle = '#1c2340'; g.font = '700 190px Fredoka'; g.fillText(EP.word, w / 2, 430);
  g.fillStyle = '#fff'; g.font = '700 110px Fredoka'; for (const [x, y] of [[160, 160], [1120, 170], [200, 600], [1080, 610], [640, 620]]) g.fillText('★', x, y);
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
const SKY = new THREE.Color(C.sky), FOG = new THREE.Color(C.fog), DUSK = new THREE.Color('#3a2f78'), DUSKFOG = new THREE.Color('#6b5a9e');
town.background = SKY.clone(); town.fog = new THREE.Fog(C.fog, 150, 470);
const tHemi = new THREE.HemisphereLight('#ffffff', C.ground, 1.25); town.add(tHemi);
const sun = new THREE.DirectionalLight('#fff4dd', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 }); sun.shadow.bias = -0.0005;
town.add(sun, sun.target);
function sunAt(x, y, z) { sun.target.position.set(x, y, z); sun.position.set(x + 70, y + 120, z + 60); }
const WATER = C.water;
const wet = (x, z) => WATER && z < WATER.z + 4 && (!WATER.depth || z > WATER.z - WATER.depth - 4);
box(900, 1, 900, C.ground, 0, -0.5, 0, town, false).castShadow = false;
{ const r = rand(3); for (let i = 0; i < 60; i++) { const x = (r() - .5) * 400, z = (r() - .5) * 400; if (!wet(x, z)) box(10 + r() * 20, 0.05, 10 + r() * 20, C.patch, x, 0.02, z, town, false); } }
if (WATER) {
  const d = WATER.depth || 420;
  box(900, 0.3, d, new THREE.MeshLambertMaterial({ color: WATER.color }), 0, 0.1, WATER.z - d / 2, town, false);
  box(900, 0.32, 3, '#e9dcb5', 0, 0.12, WATER.z + 1, town, false);                               // the shore
  if (WATER.depth) box(900, 0.32, 3, '#e9dcb5', 0, 0.12, WATER.z - d - 1, town, false);
}
// roads: one along x, one going north to the square
const ROAD = C.road || '#5d6470';
box(400, 0.2, 9, ROAD, 0, 0.1, 0, town, false); box(9, 0.2, 140, ROAD, 0, 0.1, 70, town, false);
for (let x = -195; x < 200; x += 8) box(3.5, 0.05, 0.4, '#f4f4f4', x, 0.22, 0, town, false);
box(400, 0.35, 2.4, '#d9d6cf', 0, 0.17, -5.7, town, false); box(400, 0.35, 2.4, '#d9d6cf', 0, 0.17, 5.7, town, false);
// the square, north of the road
box(44, 0.3, 34, C.square || '#efe6d2', 0, 0.15, -26, town, false);
for (let i = -20; i <= 20; i += 4) box(0.15, 0.32, 34, '#ded3bb', i, 0.16, -26, town, false);
// the big TV on the square
const bigTV = group(town, 10, 0, -38);
box(1.2, 7, 1.2, '#3b4252', -7, 3.5, 0, bigTV); box(1.2, 7, 1.2, '#3b4252', 7, 3.5, 0, bigTV);
box(20.5, 12, 1.2, '#1c2030', 0, 12.8, 0, bigTV);
const bigScreenMat = new THREE.MeshBasicMaterial({ map: TEX.exo, toneMapped: false });
const bigScreen = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 10.8), bigScreenMat); bigScreen.position.set(0, 12.8, 0.62); bigTV.add(bigScreen);
// houses on both sides of the road; windows light up when the TVs come on
const windows = [];
const NEON = ['#ff4d8d', '#3ad0ff', '#ffd43b', '#7cff6b', '#ff7a3a'];
function makeHouse(x, z, face, seed, special = false) {
  const r = rand(seed), g = group(town, x, 0, z); g.rotation.y = face > 0 ? 0 : Math.PI;
  const [h0, h1] = C.h, w = C.w + r() * 3, h = h0 + r() * (h1 - h0), d = 9;
  const wall = special ? (C.homeColor || '#f6c85f') : C.houses[seed % C.houses.length];
  const rc = special && C.roof === 'pyramid' && !C.snow ? '#c2453c' : C.roofs[seed % C.roofs.length];
  box(w, h, d, wall, 0, h / 2, 0, g);
  const roof = group(g, 0, h, 0);
  if (C.roof === 'pyramid') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 5, 4), mat(rc));
    cone.rotation.y = Math.PI / 4; cone.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); cone.position.y = 2.5; cone.castShadow = true; roof.add(cone);
  } else if (C.roof === 'mansard') {
    box(w - 0.4, 2.8, d - 0.4, rc, 0, 1.4, 0, roof); box(w - 2.4, 0.9, d - 2.4, rc, 0, 3.2, 0, roof);
    for (const s of [-1, 1]) box(0.9, 1.8, 0.9, '#c9b79a', s * w * 0.3, 3.6, -1, roof);
    for (const wx of [-w * 0.3, 0, w * 0.3]) box(1.3, 1.3, 0.5, '#f4efe4', wx, 1.4, d / 2 - 0.1, roof);
    box(w + 0.3, 0.4, d + 0.3, '#3b4252', 0, 0.2, 0, roof);
  } else if (C.roof === 'stepped') {
    for (let k = 0; k < 4; k++) box(w * (1 - k * 0.24), 1.5, d, wall, 0, 0.75 + k * 1.5, 0, roof);
    box(w * 0.2, 0.5, d + 0.2, rc, 0, 6.25, 0, roof);
  } else {
    box(w + 0.5, 0.7, d + 0.5, C.trim || '#ffffff', 0, 0.35, 0, roof);
    if (C.tanks && r() > 0.45) { const tk = group(roof, w * 0.2, 0.7, -1);
      for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) box(0.2, 1.4, 0.2, '#4a3b36', a, 0.7, b, tk);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 10), mat('#8b6b4a')); c.position.y = 2.5; c.castShadow = true; tk.add(c);
      const cc = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.9, 10), mat('#5a4636')); cc.position.y = 4; tk.add(cc); }
  }
  box(2, Math.min(4, h * 0.42), 0.3, '#7a4a2b', 0, Math.min(4, h * 0.42) / 2, d / 2 + 0.1, g);
  const wins = [], cols = w > 12.5 ? 3 : 2, floors = Math.max(1, Math.round(h / 4.4));
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const wx = cols === 3 ? (c - 1) * w * 0.32 : (c ? 1 : -1) * w * 0.3, wy = h * (f + 0.55) / floors + (f === 0 ? 0.3 : 0);
    if (f === 0 && Math.abs(wx) < 1.5) continue;
    const m = new THREE.MeshLambertMaterial({ color: '#3e5878', emissive: '#000000' });
    box(2.2, 1.9, 0.2, '#ffffff', wx, wy, d / 2 + 0.05, g, false);
    box(1.8, 1.5, 0.22, m, wx, wy, d / 2 + 0.08, g, false); wins.push(m);
  }
  if (C.signs) { const c = NEON[seed % NEON.length];
    box(1.3, h * 0.55, 0.35, new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 }), w / 2 - 0.6, h * 0.55, d / 2 + 0.5, g);
    box(w * 0.6, 1.2, 0.3, new THREE.MeshLambertMaterial({ color: NEON[(seed + 2) % 5], emissive: NEON[(seed + 2) % 5], emissiveIntensity: 0.5 }), -0.5, Math.min(4.6, h * 0.42) + 0.6, d / 2 + 0.4, g); }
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
function tree(x, z, s = 1, kind = 'round') {
  const g = group(town, x, 0, z);
  if (kind === 'pine') {
    box(0.8 * s, 2.4 * s, 0.8 * s, '#6b4226', 0, 1.2 * s, 0, g);
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry((3.2 - k * 0.8) * s, 3.2 * s, 6), mat('#2f6e4a')); c.position.y = (3.4 + k * 2.1) * s; c.castShadow = true; g.add(c);
      if (C.snow) { const w = new THREE.Mesh(new THREE.ConeGeometry((1.6 - k * 0.35) * s, 1.6 * s, 6), mat('#ffffff')); w.position.y = (4.4 + k * 2.1) * s; g.add(w); } }
  } else if (kind === 'palm') {
    for (let k = 0; k < 6; k++) box(0.7 * s, 1.5 * s, 0.7 * s, k % 2 ? '#a9825a' : '#97704b', k * 0.12 * s, (0.75 + k * 1.5) * s, 0, g);
    const top = group(g, 0.7 * s, 9 * s, 0);
    for (let k = 0; k < 6; k++) { const l = box(4.4 * s, 0.25 * s, 1.1 * s, k % 2 ? '#3fae5a' : '#2f9a4a', 2 * s, 0, 0, group(top)); l.parent.rotation.set(0, k * Math.PI / 3, -0.35); }
    box(0.7 * s, 0.7 * s, 0.7 * s, '#6b4226', 0, -0.5 * s, 0.4 * s, top);
  } else if (kind === 'baobab') {
    box(2.8 * s, 6 * s, 2.8 * s, '#9b8063', 0, 3 * s, 0, g);
    for (const a of [-1, 1]) { const b = box(0.8 * s, 3 * s, 0.8 * s, '#9b8063', a * 1.6 * s, 6.6 * s, 0, g); b.rotation.z = -a * 0.6; }
    box(6.5 * s, 1.4 * s, 5.5 * s, '#5e9e45', 0, 8.3 * s, 0, g); box(4 * s, 1 * s, 4 * s, '#6db54e', 0.6 * s, 9.3 * s, 0.4 * s, g);
  } else {
    const [l1, l2] = kind === 'sakura' ? ['#ffb7cb', '#ffd0dc'] : ['#3fa34d', '#4cb85a'];
    box(0.9 * s, 3 * s, 0.9 * s, '#7a4a2b', 0, 1.5 * s, 0, g); box(4 * s, 3.4 * s, 4 * s, l1, 0, 4.4 * s, 0, g); box(2.6 * s, 2 * s, 2.6 * s, l2, 0.3 * s, 6.6 * s, 0.2 * s, g);
    if (C.snow) box(4.1 * s, 0.5 * s, 4.1 * s, '#ffffff', 0, 6.2 * s, 0, g);
  }
  return g;
}
const LM = { x: -14, z: -100 };
{ const r = rand(5); for (let i = 0; i < 150; i++) { const x = (r() - .5) * 340, z = (r() - .5) * 340, k = C.trees[i % C.trees.length];
  if (Math.abs(z) < 24 || (Math.abs(x) < 30 && z < 0 && z > -50) || (Math.abs(x) < 8) || wet(x, z) || Math.hypot(x - LM.x, z - LM.z) < 34) continue;
  tree(x, z, 0.8 + r() * 0.6, k); } }
// the horizon
{ const r = rand(9);
  const ring = (n, f) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r() * 0.2, dist = 250 + r() * 70; const x = Math.cos(a) * dist, z = Math.sin(a) * dist;
    if (WATER && WATER.sea && z < 0) continue; f(x, z, r); } };
  if (C.far === 'mountains' || C.far === 'fuji') ring(18, (x, z) => {
    const hgt = 70 + r() * 70, rad = 45 + r() * 35;
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, hgt, 6), new THREE.MeshLambertMaterial({ color: C.mtn || '#7fa889', flatShading: true })); m.position.set(x, hgt / 2 - 2, z); town.add(m);
    const c = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.34, hgt * 0.34, 6), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true })); c.position.set(x, hgt - 2 - hgt * 0.17 + 0.5, z); town.add(c);
  });
  if (C.far === 'fuji') {
    const f = new THREE.Mesh(new THREE.ConeGeometry(150, 130, 24), new THREE.MeshLambertMaterial({ color: '#6f86b0' })); f.position.set(90, 63, -360); town.add(f);
    const c = new THREE.Mesh(new THREE.ConeGeometry(52, 45, 24), new THREE.MeshLambertMaterial({ color: '#ffffff' })); c.position.set(90, 106, -360); town.add(c);
  }
  if (C.far === 'hills' || C.far === 'dunes') ring(22, (x, z) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(40 + r() * 40, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: C.hill, flatShading: true }));
    m.scale.y = C.far === 'dunes' ? 0.28 : 0.42; m.position.set(x, -1, z); town.add(m);
  });
  if (C.far === 'skyline' || C.towers) {
    const winTex = canvasTex(64, 128, (g) => { g.fillStyle = '#5b6b85'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#a9c6e8'; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) g.fillRect(4 + i * 15, 4 + j * 16, 10, 10); });
    winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
    const n = C.far === 'skyline' ? 46 : 14;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.12 + 0.76 * r()), dist = 150 + r() * 90, hh = 40 + r() * (C.far === 'skyline' ? 90 : 60), ww = 12 + r() * 14;
      const x = Math.cos(a) * dist + 30, z = Math.sin(a) * dist - 10;
      if (Math.hypot(x - LM.x, z - LM.z) < 45) continue;
      const t = winTex.clone(); t.needsUpdate = true; t.repeat.set(ww / 12, hh / 14);
      const m = box(ww, hh, ww, new THREE.MeshLambertMaterial({ map: t, color: ['#ffffff', '#d8e4f0', '#f0e2d0'][i % 3] }), x, hh / 2, z, town, false);
      if (i % 4 === 0) { const sp = new THREE.Mesh(new THREE.ConeGeometry(ww * 0.4, hh * 0.25, 4), mat('#c9d2dc')); sp.position.set(x, hh + hh * 0.125, z); sp.rotation.y = Math.PI / 4; town.add(sp); }
    }
  }
}
const clouds = [], cloudMat = new THREE.MeshLambertMaterial({ color: C.cloud || '#ffffff', emissive: '#a7b0ba' });
{ const r = rand(21); for (let i = 0; i < (C.clouds ?? 16); i++) { const g = group(town, (r() - .5) * 360, 55 + r() * 30, -60 - r() * 200); for (let k = 0; k < 4; k++) box(10 + r() * 8, 4 + r() * 3, 8, cloudMat, k * 6 - 9, r() * 2, 0, g, false); clouds.push(g); } }

// ---------------------------------------------------------------- the landmark
function beam(a, b, t, color, parent) {
  a = V3(...a); b = V3(...b);
  const m = box(t, t, a.distanceTo(b), color, 0, 0, 0, parent);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V3(0, 0, 1), b.clone().sub(a).normalize()); return m;
}
const corners = (r, y) => [[r, y, r], [-r, y, r], [-r, y, -r], [r, y, -r]];
function lattice(g, levels, colors, t = 1.2) {   // a lattice tower: corner beams, bracing and rings between the levels
  for (let i = 0; i < levels.length - 1; i++) {
    const [r0, y0] = levels[i], [r1, y1] = levels[i + 1], col = colors[i % colors.length];
    const A = corners(r0, y0), B = corners(r1, y1);
    for (let k = 0; k < 4; k++) {
      beam(A[k], B[k], t * (1.4 - i * 0.15), col, g);
      beam(A[k], B[(k + 1) % 4], t * 0.5, col, g); beam(A[(k + 1) % 4], B[k], t * 0.5, col, g);
      beam(B[k], B[(k + 1) % 4], t * 0.6, col, g);
    }
  }
}
const LANDMARK = {
  eiffel(g) {
    const c = '#7a5c3e';
    lattice(g, [[16, 0], [7.5, 24], [4.6, 48], [1.4, 76]], [c], 1.3);
    box(18, 1.8, 18, c, 0, 24, 0, g); box(11, 1.4, 11, c, 0, 48, 0, g); box(3.4, 3, 3.4, c, 0, 76.5, 0, g); box(0.6, 8, 0.6, c, 0, 82, 0, g);
    for (const s of [-1, 1]) for (const ax of [0, 1]) {            // the arches under the first floor
      const pts = []; for (let k = 0; k <= 8; k++) { const th = Math.PI * k / 8, x = 12.4 * Math.cos(th), y = 7 + 12 * Math.sin(th), zz = s * (16 - 8.5 * y / 24);
        pts.push(ax ? [zz, y, x] : [x, y, zz]); }
      for (let k = 0; k < 8; k++) beam(pts[k], pts[k + 1], 0.9, c, g);
    }
    return 84;
  },
  atomium(g) {
    const m = new THREE.MeshLambertMaterial({ color: '#dfe4ea' }), q = new THREE.Quaternion().setFromUnitVectors(V3(1, 1, 1).normalize(), V3(0, 1, 0));
    const R = 11, cy = R * Math.sqrt(3) + 6, pts = [V3(0, 0, 0)];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) pts.push(V3(x, y, z).multiplyScalar(R).applyQuaternion(q));
    pts.forEach(p => { p.y += cy; const s = new THREE.Mesh(new THREE.SphereGeometry(4.4, 20, 14), m); s.position.copy(p); s.castShadow = true; g.add(s); });
    for (let i = 1; i < 9; i++) { beam(pts[0].toArray(), pts[i].toArray(), 1.4, '#c3cad3', g);
      for (let j = i + 1; j < 9; j++) if (Math.abs(pts[i].distanceTo(pts[j]) - 2 * R) < 0.5) beam(pts[i].toArray(), pts[j].toArray(), 1.2, '#c3cad3', g); }
    const low = pts.reduce((a, b) => (b.y < a.y ? b : a));
    beam([low.x, 0, low.z], low.toArray(), 2.2, '#c3cad3', g);
    for (const a of [0, 2.1, 4.2]) beam([Math.cos(a) * 10, 0, Math.sin(a) * 10], [low.x * 0.5, low.y + 6, low.z * 0.5], 1.4, '#c3cad3', g);
    return cy + R * Math.sqrt(3) + 5;
  },
  bigben(g) {
    const s = '#d9b779', d = '#b8945a';
    box(9, 52, 9, s, 0, 26, 0, g);
    for (const x of [-3, 0, 3]) for (const z of [-4.6, 4.6]) box(0.5, 50, 0.3, d, x, 26, z, g);
    box(10.5, 11, 10.5, s, 0, 57.5, 0, g);
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.CircleGeometry(4, 40), new THREE.MeshBasicMaterial({ map: clockTex }));
      f.position.set(Math.sin(k * Math.PI / 2) * 5.3, 57.5, Math.cos(k * Math.PI / 2) * 5.3); f.rotation.y = k * Math.PI / 2; g.add(f); }
    box(9, 7, 9, s, 0, 66.5, 0, g);
    for (const [a, b] of corners(4.2, 0)) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.8, 5, 4), mat('#4f6159')); p.position.set(a, 72.5, b); g.add(p); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 20, 4), mat('#4f6159')); roof.rotation.y = Math.PI / 4; roof.position.y = 80; roof.castShadow = true; g.add(roof);
    box(0.6, 5, 0.6, '#c9a24a', 0, 92, 0, g);
    box(70, 16, 14, s, 40, 8, 2, g);                                        // the palace beside it
    for (let x = 8; x <= 74; x += 6) { box(1.2, 5, 1.2, d, x, 18.5, 9, g); box(3, 4, 0.3, '#5b6b80', x - 3, 9, 9.1, g); }
    return 94;
  },
  liberty(g) {
    const green = '#6dbfa1', dg = '#5aa88c';
    box(26, 4, 26, '#bba98c', 0, 2, 0, g); box(13, 18, 13, '#cdbb9c', 0, 13, 0, g); box(15, 2, 15, '#bba98c', 0, 22, 0, g);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.4, 20, 10), mat(green)); robe.position.y = 33; robe.castShadow = true; g.add(robe);
    box(5.6, 6, 4, green, 0, 45, 0, g);
    box(3.2, 3.8, 3.2, green, 0, 50, 0, g);
    for (let k = 0; k < 7; k++) { const a = -0.9 + k * 0.3, sp = box(0.4, 2.6, 0.3, dg, Math.sin(a) * 1.9, 53 + Math.cos(a) * 1.2, 0.6, g); sp.rotation.z = -a; }
    beam([2.6, 46.5, 0], [4.2, 60, -0.4], 1.6, green, g);                    // raised arm and torch
    box(1.6, 2.4, 1.6, '#c9a24a', 4.3, 61.4, -0.4, g);
    box(1.4, 2.4, 1.4, new THREE.MeshLambertMaterial({ color: '#ffb400', emissive: '#ff9500', emissiveIntensity: 0.8 }), 4.3, 63.5, -0.4, g);
    beam([-2.8, 46, 0], [-3.6, 40.5, 1.6], 1.4, green, g); { const tb = box(2.6, 3.6, 0.8, dg, -3.6, 41.5, 2.4, g); tb.rotation.z = 0.2; }
    return 66;
  },
  biosphere(g) {
    const w = new THREE.Mesh(new THREE.IcosahedronGeometry(24, 3), new THREE.MeshBasicMaterial({ color: '#8fa3b8', wireframe: true })); w.position.y = 16; g.add(w);
    const s = new THREE.Mesh(new THREE.SphereGeometry(23.5, 28, 20), new THREE.MeshLambertMaterial({ color: '#cfe6f7', transparent: true, opacity: 0.45 })); s.position.y = 16; g.add(s);
    box(30, 3, 30, '#e8eef4', 0, 1.5, 0, g);
    return 42;
  },
  tokyotower(g) {
    const red = '#ec4a2a', wht = '#f4f4f4';
    lattice(g, [[15, 0], [9, 18], [5.6, 40], [3.6, 60], [1.6, 80]], [red, wht, red, wht], 1.2);
    box(13, 4.5, 13, wht, 0, 40, 0, g); box(13.4, 1, 13.4, '#5b6b80', 0, 40.5, 0, g); box(7.6, 2.6, 7.6, wht, 0, 60, 0, g);
    for (let k = 0; k < 4; k++) box(0.8, 5, 0.8, k % 2 ? wht : red, 0, 82.5 + k * 5, 0, g);
    return 100;
  },
  opera(g) {
    box(52, 4, 30, '#d8c7a8', 0, 2, 0, g); for (let k = 0; k < 6; k++) box(52 - k * 3, 0.6, 1.2, '#cdb998', 0, 4.2 + k * 0.3, 15 - k * 1.2, g);
    const shell = (x, z, s, ry) => { const m = new THREE.Mesh(new THREE.SphereGeometry(10, 20, 10, 0, Math.PI, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f6f5ef', side: THREE.DoubleSide }));
      m.scale.set(0.55 * s, 2.0 * s, 1.0 * s); m.rotation.y = ry; m.position.set(x, 4, z); m.castShadow = true; g.add(m); };
    [[-16, -5, 1.25], [-6, -5, 1.05], [3, -5, 0.85], [10, -5, 0.6]].forEach(([x, z, s]) => shell(x, z, s, Math.PI / 2));
    [[-13, 7, 0.95], [-4, 7, 0.75], [4, 7, 0.55]].forEach(([x, z, s]) => shell(x, z, s, Math.PI / 2));
    // the harbour bridge, further along the water
    const b = group(g, 95, 0, -40), arc = [];
    for (let k = 0; k <= 16; k++) arc.push([-45 + 90 * k / 16, 6 + 34 * Math.sin(Math.PI * k / 16)]);
    for (const z of [-4, 4]) for (let k = 0; k < 16; k++) beam([arc[k][0], arc[k][1], z], [arc[k + 1][0], arc[k + 1][1], z], 1.6, '#7d8791', b);
    box(110, 1.4, 10, '#7d8791', 0, 18, 0, b); for (const x of [-52, 52]) box(7, 24, 12, '#cdbb9c', x, 12, 0, b);
    return 40;
  },
  burj(g) {
    let y = 0;
    for (let i = 0; i < 12; i++) { const s = 17 * (1 - i * 0.07), h = 15;
      box(s, h, s * 0.75, i % 2 ? '#b7c8d9' : '#c9d8e6', (i % 3 - 1) * 1.2, y + h / 2, 0, g); box(s * 0.5, h, s * 0.95, '#a9bccf', (i % 3 - 1) * 1.2, y + h / 2, 0, g); y += h; }
    const sp = new THREE.Mesh(new THREE.ConeGeometry(2.6, 45, 6), mat('#c9d8e6')); sp.position.y = y + 22; sp.castShadow = true; g.add(sp);
    return y + 45;
  },
  renaissance(g) {
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(16, 36, 16, 12), new THREE.MeshLambertMaterial({ color: '#a8895c', flatShading: true })); hill.position.y = 8; hill.castShadow = true; g.add(hill);
    box(10, 3, 8, '#cfc2a8', 0, 17.5, 0, g);
    const bronze = '#7b4f2a', mk = (sc) => { const P = makePerson({ skin: bronze, shirt: bronze, pants: bronze, hair: bronze, shoes: bronze, scale: sc }); P.face.visible = false; g.add(P.root); return P; };
    const man = mk(5.2), woman = mk(4.6), child = mk(2.2);
    pose(man, { x: 0, y: 19, z: 0, ry: 0.3, armR: 2.7, fwdR: 0.6, armL: 0.5, fwdL: 0.5, lean: -0.15, nod: -0.2 });
    pose(woman, { x: -6, y: 19, z: -2, ry: 0.5, armL: 0.6, fwdL: -1.4, armR: 0.3, lean: -0.1, nod: -0.15 });
    pose(child, { x: 8.6, y: 46, z: 2, ry: 0.3, armR: 2.6, fwdR: 1.0, armL: 1.0, fwdL: 1.2, lean: -0.3 });
    return 62;
  },
  echangeur(g) {
    box(16, 5, 16, '#cfc8bb', 0, 2.5, 0, g);
    box(6, 130, 6, '#ddd7cb', 0, 65, 0, g);
    for (let k = 0; k < 4; k++) { const f = group(g, 0, 0, 0); f.rotation.y = k * Math.PI / 2; box(1.4, 120, 4, '#c9c2b4', 0, 60, 4.2, f); box(1.4, 10, 9, '#c9c2b4', 0, 5, 6, f); }
    box(14, 7, 14, '#bfb8aa', 0, 128, 0, g); box(15, 1.2, 15, '#ffd43b', 0, 132, 0, g); box(8, 8, 8, '#d9d4c9', 0, 136, 0, g);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.8, 30, 6), mat('#9aa5b1')); ant.position.y = 155; g.add(ant);
    // pirogues on the river
    for (const [x, z] of [[40, -45], [-60, -60], [90, -80]]) { box(14, 1.2, 2.2, '#7a4a2b', x, 0.6, z, g); box(1.2, 2.6, 1.2, '#e5372f', x + 3, 1.8, z, g); }
    return 170;
  },
};
const lmG = group(town, LM.x, 0, LM.z);
const LMH = LANDMARK[C.landmark](lmG);
lmG.traverse(m => { if (m.isMesh) m.castShadow = true; });

// ---------------------------------------------------------------- traffic
function makeVehicle(kind, col) {
  const g = group(town);
  const wheels = (xs, z) => { for (const x of xs) for (const s of [-1, 1]) box(1.2, 1.2, 0.5, '#22252b', x, 0.6, s * z, g); };
  if (kind === 'bus' || kind === 'tram' || kind === 'dbus') {
    const h = kind === 'dbus' ? 7 : 3.8;
    box(12, h, 3, col, 0, 0.8 + h / 2, 0, g);
    box(11, 1.1, 3.05, '#bfe9ff', 0, 3.2, 0, g); if (kind === 'dbus') box(11, 1.1, 3.05, '#bfe9ff', 0, 6.2, 0, g);
    if (kind === 'tram') box(0.3, 2, 0.3, '#3b4252', 0, 5.6, 0, g);
    wheels([-4, 4], 1.4);
  } else if (kind === 'minibus') {
    box(7.5, 3, 2.8, col, 0, 2.1, 0, g); box(6.8, 1, 2.85, '#bfe9ff', -0.2, 2.8, 0, g); box(7.6, 0.5, 2.9, col === '#ffc400' ? '#2e86de' : '#ffc400', 0, 1.3, 0, g);
    box(5, 0.5, 2, '#3b4252', -0.5, 3.85, 0, g); wheels([-2.5, 2.5], 1.3);
  } else {
    box(5.4, 1.5, 2.6, col, 0, 1.3, 0, g); box(3, 1.2, 2.4, col, -0.3, 2.6, 0, g); box(3.05, 0.8, 2.45, '#9fd8e8', -0.3, 2.6, 0, g);
    if (kind === 'cab') box(1.2, 0.5, 0.8, '#ffffff', -0.3, 3.45, 0, g);
    wheels([-1.8, 1.8], 1.25);
  }
  return g;
}
const traffic = [];
{ const r = rand(61); for (let i = 0; i < 8; i++) traffic.push({ g: makeVehicle(C.cars.kinds[i % C.cars.kinds.length], C.cars.colors[i % C.cars.colors.length]), lane: i % 2, off: i * 41 + r() * 20, v: 7 + r() * 4 }); }
let trafficOff = false;
function moveTraffic(t) {
  traffic.forEach(c => { c.g.visible = !trafficOff; const dir = c.lane ? -1 : 1, x = (((c.off + t * c.v * dir) % 320) + 320) % 320 - 160;
    c.g.position.set(x, 0, dir > 0 ? 2.3 : -2.3); c.g.rotation.y = dir > 0 ? 0 : Math.PI; });
}

// townspeople on the square
const SKINS = ['#8d5a3b', '#f1c27d', '#c68642', '#e0ac69', '#5a3825'];
const SHIRTS = ['#e4572e', '#3fae5a', '#2e86de', '#ffd43b', '#9b59b6', '#ff8fab', '#20a39e'];
const crowd = [];
{ for (let i = 0; i < 12; i++) { const hat = C.crowdHats ? C.crowdHats[i % C.crowdHats.length] : null;
  crowd.push(makePerson({ skin: (i % 3 ? C.fam.skin : SKINS[i % 5]), shirt: SHIRTS[i % 7], pants: ['#34495e', '#2c3e50', '#6c5ce7', '#795548'][i % 4],
    hair: i % 2 ? C.fam.hair : ['#2b1a12', '#5a3825', '#111', '#c48a3a'][i % 4], hairStyle: hat && hat.kind !== 'cap' && hat.kind !== 'beanie' ? 'none' : ['short', 'long', 'buns', 'spiky'][i % 4],
    hat, scale: i % 3 === 2 ? 0.75 : 1 })); } }
crowd.forEach(p => town.add(p.root));
// the letters in the sky (the final episode) and the kids of all ten cities, each holding up a letter
const skyLetters = [];
for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), new THREE.MeshBasicMaterial({ map: tileTex(EP.word[i]), transparent: true, toneMapped: false, side: THREE.DoubleSide }));
  m.visible = false; town.add(m); skyLetters.push(m); }
const allKids = [];
const stage = box(21, 3, 6, '#e5372f', 0, 1.5, -24, town); box(21.4, 0.4, 6.4, '#ffd43b', 0, 1.6, 0, stage); stage.visible = false;
if (EP.n === 10) ORDER.forEach((id, i) => {
  const c = CITY[id], P = makePerson({ skin: c.fam.skin, hair: c.fam.hair, scale: 0.78, shoes: '#ffd43b', ...c.fam.kid });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: tileTex(EP.word[i]), transparent: true, toneMapped: false }));
  sign.position.set(0, 8.6, 0.7); P.root.add(sign); P.root.visible = false; town.add(P.root); allKids.push(P);
});
// snow
const snowTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const flakes = [];
if (C.snow) for (let i = 0; i < 260; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: snowTex, transparent: true, depthWrite: false })); s.scale.set(0.45, 0.45, 1); town.add(s); flakes.push(s); }
function snowfall(t) {
  const r = rand(17), c = camera.position;
  flakes.forEach(s => { const x = (r() - .5) * 60, y = r() * 40, z = (r() - .5) * 60, v = 2 + r() * 1.5;
    s.position.set(c.x + x + Math.sin(t + y) * 0.8, c.y - 12 + ((((y - t * v) % 40) + 40) % 40), c.z + z - 15); });
}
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
const wallMat = new THREE.MeshLambertMaterial({ color: C.room.wall });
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
box(16, 0.08, 11, C.room.rug, 0, 0.04, 2, room, false); box(14.6, 0.09, 9.6, C.room.rug2, 0, 0.05, 2, room, false);
const sofa = group(room, 0, 0, 10);
box(15, 2, 4.4, C.room.sofa, 0, 1.6, 0, sofa); box(15, 4.2, 1.4, C.room.sofa2, 0, 3.5, 1.7, sofa);
box(1.4, 3.2, 4.4, C.room.sofa2, -7.5, 2.2, 0, sofa); box(1.4, 3.2, 4.4, C.room.sofa2, 7.5, 2.2, 0, sofa);
const table = group(room, -8.5, 0, 4);
box(5, 0.4, 3, '#a8714d', 0, 2, 0, table); for (const [a, b] of [[-2, -1.1], [2, -1.1], [-2, 1.1], [2, 1.1]]) box(0.35, 1.8, 0.35, '#8b5a3c', a, 0.9, b, table);
const plant = group(room, -13, 0, -8); box(2.4, 2.4, 2.4, '#e07a5f', 0, 1.2, 0, plant); box(3.4, 3.4, 3.4, '#3fa34d', 0, 4.2, 0, plant); box(2.2, 2.2, 2.2, '#4cb85a', 0.4, 6.4, 0.2, plant);
const lampG = group(room, 12.5, 0, -8); box(1.6, 0.4, 1.6, '#3b4252', 0, 0.2, 0, lampG); box(0.3, 8, 0.3, '#3b4252', 0, 4.2, 0, lampG);
const shadeMat = new THREE.MeshLambertMaterial({ color: '#fff0c8', emissive: '#000000' }); box(2.8, 2.2, 2.8, shadeMat, 0, 9, 0, lampG);
// frames on the wall
box(4, 3, 0.2, '#ffffff', -10, 12, -10.4, room, false); box(3.4, 2.4, 0.22, '#9fd8e8', -10, 12, -10.38, room, false);
box(3, 4, 0.2, '#ffffff', 11, 13, -10.4, room, false); box(2.4, 3.4, 0.22, '#f4a3a8', 11, 13, -10.38, room, false);


// the family (the narrator is the kid of the episode)
const F = C.fam;
const kid = makePerson({ skin: F.skin, hair: F.hair, scale: 0.78, shoes: '#ffd43b', ...F.kid });
const sis = makePerson({ skin: F.skin, hair: F.hair, scale: 0.66, star: true, shoes: '#ff8b8b', ...F.sib });
const dad = makePerson({ skin: F.skin, hair: F.hair, ...F.dad });
const mom = makePerson({ skin: F.skin, hair: F.hair, ...F.mom });
const fox = makeFox();
[kid, sis, dad, mom].forEach(p => room.add(p.root)); room.add(fox.root);

// phone (and the hand that holds it), remote
const SK = F.skin;
const phone = group(room);
box(2.1, 4.3, 0.25, '#1c2030', 0, 0, 0, phone);
const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.9), new THREE.MeshBasicMaterial({ map: phoneTex, toneMapped: false })); phoneScreen.position.z = 0.13; phone.add(phoneScreen);
const hand = group(phone); box(2.5, 1.4, 1.2, SK, 0, -1.9, -0.45, hand); box(0.6, 1.4, 0.6, SK, 1.3, -0.8, -0.2, hand); box(0.6, 1.2, 0.6, SK, -1.3, -0.9, -0.2, hand);
const finger = group(room); box(0.34, 0.34, 1.6, SK, 0, 0, 0.8, finger); box(1.1, 0.8, 1.2, SK, 0.15, -0.2, 2, finger);
const remote = group(room);
box(1.1, 0.35, 3.6, '#2b2f3a', 0, 0, 0, remote);
const rButtons = [];
const BCOL = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444'];
BCOL.forEach((c, i) => { const b = box(0.38, 0.18, 0.38, c, (i % 2 ? 0.24 : -0.24), 0.22, -0.7 + Math.floor(i / 2) * 0.55, remote, false); rButtons.push(b); });
box(0.5, 0.2, 0.5, '#ffffff', 0, 0.22, 0.6, remote, false);
const remoteHand = group(remote); box(1.3, 0.8, 1.5, SK, 0, -0.5, 1.05, remoteHand); box(0.4, 0.4, 0.9, SK, -0.62, 0.05, 0.6, remoteHand);
// the question marks of the secret (episode 1), in the living room
const qTiles = [];
for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: tileTex('?'), transparent: true, toneMapped: false })); m.visible = false; room.add(m); qTiles.push(m); }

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
const shots = S.shots.map(([name, t, hit], i) => ({ name, hit: hit == null ? null : hit + OFF, start: i === 0 ? 0 : t + OFF, end: i + 1 < S.shots.length ? S.shots[i + 1][1] + OFF : S.duration }));
const shot = (n) => shots.find(s => s.name === n);
const hitT = (n) => { const s = shot(n); return s.hit ?? s.start + 0.8; };
// times of the words of a shot that match a test (single letters, "lettres"...)
const wordsIn = (n, test) => { const s = shot(n); if (!s) return []; return S.words.filter(w => w[1] + OFF >= s.start - 0.01 && w[1] + OFF < s.end && test(w[0])).map(w => w[1] + OFF); };
const isLetter = (w) => /^[A-Z][,.!:;…]*$/.test(w.trim());
let scene = room, shake = 0;
const $ = s => document.querySelector(s);

function setCam(pos, look, fov = 50) { camera.position.copy(pos); camera.lookAt(look); camera.fov = fov; camera.updateProjectionMatrix(); }
function camMove(from, to, lookA, lookB, k, fov = 50) { const e = ease(k); setCam(lerpV(from, to, e), lerpV(lookA, lookB, e), fov); }
function to(sc, P) { if (P.root.parent !== sc) sc.add(P.root); }

function resetRoom({ evening = false, dim = 0 } = {}) {
  scene = room;
  [kid, sis, dad, mom].forEach(p => { to(room, p); p.root.visible = false; }); fox.root.visible = false; fox.hat.visible = true; foxTo(room);
  phone.visible = false; finger.visible = false; remote.visible = false; rays.visible = false; hidePool(sparkRoom); qTiles.forEach(m => { m.visible = false; });
  roomDebris.forEach(b => { b.position.y = -50; }); ceiling.visible = true;
  screen.visible = true; screen.scale.set(1, 1, 1); screenGlowMat.opacity = 0; screenMat.map = TEX.exo; screenMat.color.set('#ffffff');
  tvButton.scale.set(1, 1, 1);
  const e = evening ? 1 : 0;
  rHemi.intensity = 1.7 - e * 0.7 - dim * 1.1; rSun.intensity = 1.5 - e * 1.3 - dim * 1.3;
  rHemi.color.set(evening ? '#c9c4ff' : '#fff6e8');
  lamp.intensity = evening ? 260 : 0; tvLight.intensity = evening || dim ? 160 : 0; shadeMat.emissive.set(evening ? '#ffc46b' : '#000000');
  winMat.color.set(evening || dim ? '#1e2a5a' : C.sky);
  room.background.set(evening || dim ? '#5b4a6b' : '#f3d9b1');
}
function resetTown({ windowsOn = 1, dusk = 0 } = {}) {
  scene = town; hidePool(sparkTown); hidePool(trail); trafficOff = false; stage.visible = false;
  crowd.forEach(p => { p.root.visible = false; }); fox.root.visible = false; allKids.forEach(p => { p.root.visible = false; });
  skyLetters.forEach(m => { m.visible = false; });
  debris.forEach(b => { b.position.y = -50; }); home.roof.visible = true;
  windows.forEach(w => w.mats.forEach(m => { m.emissive.set(windowsOn ? '#7fd0ff' : '#000000'); m.color.set(windowsOn ? '#bfe9ff' : '#3e5878'); }));
  bigScreenMat.map = TEX.exo;
  town.background.copy(SKY).lerp(DUSK, dusk); town.fog.color.copy(FOG).lerp(DUSKFOG, dusk);
  tHemi.intensity = 1.25 - dusk * 0.55; sun.intensity = 2.1 - dusk * 1.5;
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
const LMV = (k) => V3(LM.x, LMH * k, LM.z);
function crowdLookUp(t, { faceAway = false } = {}) {
  crowd.forEach((p, i) => { const r = rand(i + 40); pose(p, { x: -12 + (i % 6) * 5 + r() * 1.5, z: -16 - Math.floor(i / 6) * 6 - r() * 2, ry: faceAway ? Math.PI : 0,
    nod: faceAway ? 0.5 : -0.5, face: i % 2 ? 'wow' : 'o', armL: 2.2 + Math.sin(t * 8 + i) * 0.4, armR: i % 3 ? 2.6 : 0.3, hop: Math.abs(Math.sin(t * 6 + i)) * 0.4 }); });
}

const SHOT = {
  town(t, u, d) {
    resetTown(); sunAt(LM.x, 0, LM.z + 50);
    crowd.slice(0, 6).forEach((p, i) => pose(p, { x: -8 + i * 4, z: -22 + (i % 2) * 4, ry: Math.PI + (i - 2.5) * 0.15, legs: Math.sin(t * 7 + i) * 0.4, armL: .1, armR: .1 }));
    const k = u / Math.max(d, 2.5), far = LMH > 120;
    camMove(V3(LM.x + 60, far ? 20 : 30, 34), V3(LM.x + 30, far ? 12 : 16, -18), LMV(0.55), LMV(far ? 0.62 : 0.5), k, far ? 62 : 54);
  },
  tvsOn(t, u, d) {
    resetTown({ windowsOn: 0 }); sunAt(-40, 0, -10);
    const camX = lerp(-118, -40, ease(u / d));
    windows.forEach(w => { const on = t > shot('tvsOn').start + 0.15 + (w.x - (-130)) * 0.012;
      w.mats.forEach(m => { m.emissive.set(on ? '#6fc8ff' : '#000000'); m.color.set(on ? '#cfefff' : '#3e5878'); }); });
    setCam(V3(camX, 10, 12), V3(camX + 24, 5, -14), 60);
  },
  foxOut(t, u, d) {
    resetRoom(); foxTo(room);
    const t0 = hitT('foxOut');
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
    const hatAt = hitT('foxHi'), sh = shot('foxHi');
    const hk = clamp((t - hatAt + 0.1) / 0.35);
    fox.hat.visible = hk > 0; fox.hat.scale.setScalar(back(hk));
    foxPose(fox, { x: 0, z: -1, ry: -0.15, armR: 2.5 + Math.sin(t * 10) * 0.35, armL: 0.2, face: hk > 0 ? 'happy' : 'smile', nod: idle(t) * 0.5, tail: Math.sin(t * 5) * 0.4,
      mouth: EP.n > 1 ? talk(t, sh.start, sh.end) : 0 });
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
    const press = hitT('remote');
    remote.visible = true; remote.position.set(1.5, 4.7, 6.6); remote.rotation.set(0.95, 0.25, 0); remoteHand.visible = true;
    rButtons.forEach((b, i) => { const k = i === 0 ? clamp(1 - Math.abs(t - press - 0.08) / 0.15) : 0; b.position.y = 0.22 - k * 0.12; b.material = mat(BCOL[i], k > 0 ? { emissive: '#555555' } : undefined); });
    remoteHand.position.y = 0;
    screenGlowMat.opacity = clamp(1 - Math.abs(t - press - 0.15) / 0.25) * 0.35;
    burst(sparkRoom, V3(-3.5, 7, -8.4), (t - press - 0.05) / 0.7, { n: 18, radius: 3, size: 1, seed: 12 });
    camMove(V3(2.2, 6.8, 11), V3(2, 6.7, 10.2), V3(0.4, 4.4, -8), V3(0.4, 4.7, -8), u / d, 56);
  },
  secret(t, u, d) {
    resetRoom({ dim: 0.6 }); foxTo(room);
    const sh = shot('secret');
    foxPose(fox, { x: 0, z: -1, ry: -0.08, armL: 0.25, armR: 1.0, fwdR: 1.0, face: 'smile', mouth: talk(t, sh.start, sh.end), nod: 0.1 + idle(t) * 0.4, look: Math.sin(t * 1.3) * 0.15, tail: Math.sin(t * 3) * 0.3 });
    const at = wordsIn('secret', w => /^(lettres|letters)/i.test(w))[0] ?? sh.start + 1.5;
    qTiles.forEach((m, i) => { const k = clamp((t - at - i * 0.09) / 0.35); m.visible = k > 0; const a = Math.PI * (0.92 - i * 0.84 / 9);
      m.position.set(Math.cos(a) * 6.2, 8.6 + Math.sin(a) * 2.6 + Math.sin(t * 2 + i) * 0.15, -2.5); m.scale.setScalar(Math.max(0.001, back(k))); m.rotation.z = Math.sin(t * 1.5 + i) * 0.1; });
    burst(sparkRoom, V3(0, 9, -2.5), (t - at) / 1.2, { n: 24, radius: 7, size: 0.9, seed: 9 });
    camMove(V3(0.8, 6.8, 11.5), V3(0.2, 6.6, 8.6), V3(0, 6.2, -2), V3(0, 6.6, -2), u / d, 50);
  },
  glow(t, u, d) {
    resetRoom({ dim: 0.75 });
    phone.visible = true; phone.position.set(-8.5, 2.35, 4); phone.rotation.set(-Math.PI / 2, 0, 0.4);
    const k = clamp(u / d), on = hitT('glow');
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
    const k = clamp(u / d), done = hitT('scan');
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
    const dur = Math.min(1.6, d * 0.75), p = clamp((u - 0.15) / dur);
    phoneTex.redraw('slate', p, t);
    const [sx, sy] = glyphAt(Math.max(0.001, p)).tip;              // the fingertip follows the line of the letter
    finger.visible = p < 1;
    const local = V3((sx / 400 - 0.5) * 1.9, (0.5 - sy / 820) * 3.9, 0.3); phone.localToWorld(local);
    finger.position.copy(local); finger.lookAt(local.clone().add(V3(0.5, -0.9, 0.6)));
    burst(sparkRoom, V3(0.5, 6.3, 3.2), (u - 0.15 - dur) / 0.8, { n: 20, radius: 3, size: 0.9, seed: 31 });
    camMove(V3(0, 6.6, 7.6), V3(0, 6.5, 7.1), V3(0, 5.6, 3), V3(0, 5.6, 3), u / d, 44);
  },
  jump(t, u, d) {
    resetRoom(); foxTo(room);
    const up = hitT('jump');
    const k = clamp((t - up) / 0.9);
    const crouch = t < up ? clamp((t - shot('jump').start) / 0.3) : Math.max(0, 1 - (t - up) * 10);
    foxPose(fox, { x: 1, y: easeIn(k) * 26, z: 0, ry: 0.2, crouch, armL: k > 0 ? 2.8 : 0.5, armR: k > 0 ? 2.8 : 0.5, face: k > 0 ? 'happy' : 'smile', legs: 0 });
    pose(kid, { x: -3.5, z: 4, ry: Math.PI * 0.85, sit: true, face: k > 0.2 ? 'wow' : 'smile', nod: -k * 0.6, armL: 1 + k, armR: 1 + k });
    setCam(V3(5, 3, 8), V3(0.5, lerp(4.5, 15, easeOut(k)), 0), 62);
    const kc = clamp((t - up - 0.55) / 0.8);
    roomDebris.forEach((b, i) => { if (kc <= 0) return; const r = rand(i + 5); b.position.set(1 + (r() - .5) * 8 * kc, 18 - kc * kc * 12 + r() * 2, (r() - .5) * 6 * kc); b.rotation.set(kc * 5 * r(), kc * 4, 0); });
    shake = kc > 0 && kc < 0.4 ? 0.3 : 0;
  },
  roof(t, u, d) {
    resetTown(); sunAt(40, 0, -30); foxTo(town);
    const t0 = shot('roof').start + 0.1, k = clamp((t - t0) / 1.6);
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
    resetTown(); sunAt(0, 0, -26); foxTo(town); trafficOff = true;
    crowdLookUp(t);
    const fy = 34 + u * 6;
    foxPose(fox, { x: 6, y: fy, z: -60, armL: 2.8, armR: 2.8, face: 'happy', scale: 1.8, spin: 0.2 });
    trail.forEach((s, i) => { s.visible = true; s.position.set(6 + Math.sin(i * 1.3) * 1.2, fy - 3 - i * 1.6, -60); const sc = 4 * (1 - i / trail.length); s.scale.set(sc, sc, 1); });
    const tall = clamp((LMH - 60) / 120);
    camMove(V3(-2, 2.2, 4), V3(-1, 2.2, 1), V3(0, 16 + tall * 10, -40), V3(1, 22 + tall * 12, -46), u / d, 62);
  },
  evening(t, u, d) {
    resetRoom({ evening: true }); screenMat.map = TEX.parents;
    pose(dad, { x: -2.2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: .2, armR: .2, face: 'neutral' });
    pose(mom, { x: 2.2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: .2, armR: .2, face: 'neutral' });
    camMove(V3(7, 9, -4), V3(5, 8.4, -2), V3(0, 5.8, 9.3), V3(0, 6, 9.3), u / d, 56); screenGlowMat.opacity = 0;
  },
  noAds(t, u, d) {
    resetRoom({ evening: true }); screenMat.map = TEX.parents;
    const k = clamp((t - hitT('noAds')) / 0.35);
    pose(dad, { x: -2.2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: .2, armR: 0.2 + 1.1 * k, face: k > 0.5 ? 'happy' : 'smile' });
    pose(mom, { x: 2.2, z: 9.3, ry: Math.PI, sit: true, y: 1.3, armL: 0.2 + 1.1 * k, armR: .2, face: k > 0.5 ? 'happy' : 'smile' });
    camMove(V3(1, 8, 8), V3(0.6, 7.9, 5), V3(0, 7.6, -9), V3(0, 7.7, -9), u / d, 50);
  },
  bye(t, u, d) {
    resetRoom({ evening: true }); foxTo(room); screenMat.map = TEX.home;
    const sh = shot('bye');
    foxPose(fox, { x: 0, z: -2, ry: 0.1, armR: 2.5 + Math.sin(t * 9) * 0.4, armL: 0.25, face: Math.sin(t * 3) > 0.6 ? 'wink' : 'happy', mouth: talk(t, sh.start - 0.2, sh.end), nod: Math.sin(t * 4) * 0.05, tail: Math.sin(t * 5) * 0.4 });
    camMove(V3(1, 5.8, 8.5), V3(0.6, 5.6, 7.2), V3(0, 4.7, -2), V3(0, 4.8, -2), u / d, 46);
  },
  dive(t, u, d) {
    resetRoom({ evening: true }); foxTo(room); screenMat.map = TEX.next;
    const go = hitT('dive'), k = clamp((t - go + 0.3) / 0.8);
    pose(kid, { x: -3.2, z: 3.5, ry: Math.PI * 0.95, armR: 2.6 + Math.sin(t * 10) * 0.35, armL: 0.3, face: 'happy' });
    pose(sis, { x: 3, z: 4, ry: Math.PI * 1.05, armL: 2.6 + Math.sin(t * 9 + 1) * 0.35, armR: 0.3, face: 'happy' });
    if (k < 1) { const p = lerpV([0.5, 0, -1.5], [0, 7.8, -8.6], easeIn(k)); p.y += Math.sin(k * Math.PI) * 4;
      foxPose(fox, { x: p.x, y: p.y, z: p.z, scale: lerp(1, 0.12, easeIn(k)), spin: -easeIn(k) * Math.PI * 2, armL: 2.8, armR: 2.8, face: 'happy', legs: 0.5,
        crouch: k <= 0 ? clamp((t - shot('dive').start) / 0.3) * 0.6 : 0 }); }
    const s = clamp((t - go - 0.4) / 0.5);
    rays.visible = s > 0; rays.position.set(0, 7.8, -8.45); rays.rotation.set(0, 0, -t * 2.5); rays.scale.setScalar(0.4 + s * 0.6); rays.material.opacity = s * (1 - clamp((t - go - 1.6) / 0.8));
    screenGlowMat.opacity = clamp(1 - Math.abs(t - go - 0.5) / 0.35) * 0.7;
    burst(sparkRoom, V3(0, 7.8, -8), (t - go - 0.45) / 1, { n: 36, radius: 7, size: 1.4, seed: 14 });
    camMove(V3(1.5, 7.5, 13.5), V3(1, 7.4, 11.5), V3(0, 6.2, -8), V3(0, 7.2, -8.6), u / d, 52);
  },
  reveal(t, u, d) {
    resetTown({ dusk: clamp(u / 1.2) }); sunAt(0, 0, -40); foxTo(town);
    const lit = wordsIn('reveal', isLetter);
    skyLetters.forEach((m, i) => { const at = lit[i] ?? shot('reveal').start + 1.5 + i * 0.35, k = clamp((t - at) / 0.35);
      m.visible = true; const a = (i - 4.5) / 4.5; m.position.set(a * 25, 44 - a * a * 6, -60); m.rotation.set(0.15, -a * 0.25, 0);
      m.scale.setScalar(k > 0 ? back(k) * 1 + Math.sin(t * 4 + i) * 0.03 : 0.85); m.material.color.set(k > 0 ? '#ffffff' : '#3d3f6b'); });
    crowdLookUp(t, { faceAway: true });
    foxPose(fox, { x: 0, y: 28 + Math.sin(t * 2) * 1.5, z: -50, armL: 2.8, armR: 2.8, face: 'happy', scale: 1.4 });
    burst(sparkTown, V3(0, 44, -62), ((t - (lit[0] ?? 0)) % 2) / 2, { n: 30, radius: 30, size: 2.5, seed: 70 });
    camMove(V3(2, 4, 14), V3(1, 5, 8), V3(0, 34, -60), V3(0, 38, -62), u / d, 64);
  },
  party(t, u, d) {
    resetTown({ dusk: 0.8 }); sunAt(0, 0, -20); foxTo(town); bigScreenMat.map = TEX.stars; trafficOff = true; stage.visible = true;
    const hit = hitT('party'), on = t > hit - 0.1;
    allKids.forEach((P, i) => { const back_ = i < 5, x = back_ ? (i - 2) * 3.5 : (i - 7) * 3.5;
      pose(P, { x, y: back_ ? 3 : 0, z: back_ ? -24 : -19, ry: 0, armL: 2.9, armR: 2.9, face: on ? 'happy' : 'smile', hop: on ? Math.abs(Math.sin(t * 7 + i)) * 0.8 : 0 }); });
        foxPose(fox, { x: 0, y: 12.5 + Math.abs(Math.sin(t * 5)) * 1.5, z: -26, armL: 2.6, armR: 2.6, face: 'happy', scale: 0.9, tail: Math.sin(t * 8) * 0.5, mouth: talk(t, shot('party').start, hit) });
    burst(sparkTown, V3(0, 14, -18), ((t - hit) % 1.4) / 1.4, { n: on ? 50 : 0, radius: 16, size: 1.6, seed: 80 + Math.floor((t - hit) / 1.4) });
    camMove(V3(0, 7.8, 12), V3(0, 7.5, 9.5), V3(0, 8.2, -21), V3(0, 8.5, -21), u / d, 52);
  },
  cta(t, u, d) {
    resetTown({ dusk: EP.n === 10 ? 0.5 : 0 }); sunAt(10, 0, -30); foxTo(town); bigScreenMat.map = TEX.home;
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

// the letters found so far: recalled at the start (the voice reads them), the new one when the kid has traced it
const RECAP = EP.n > 1 ? wordsIn('town', isLetter) : [];
const TR = shot('trace'), TRACE_DONE = TR.start + 0.15 + Math.min(1.6, (TR.end - TR.start) * 0.75);
const HUD_START = EP.n === 1 ? (wordsIn('secret', w => /^(lettres|letters)/i.test(w))[0] ?? shot('secret').start + 1) : (RECAP.length ? RECAP[0] - 0.45 : shots[1].start);
const TITLE_END = EP.n === 1 ? shots[1].start : HUD_START;
const FILL = EP.word.split('').map((_, i) => i < EP.n - 1 ? (RECAP[i] ?? HUD_START + 0.3 + i * 0.25) : i === EP.n - 1 ? TRACE_DONE : Infinity);
const APPEAR = FILL.map((_, i) => EP.n === 1 ? HUD_START + i * 0.09 : HUD_START);
const hud = $('#hud'), tiles = [];
for (let i = 0; i < 10; i++) { const d = document.createElement('div'); d.className = 'tile'; $('#tiles').appendChild(d); tiles.push(d); }
function drawHud(t, sh, { force } = {}) {
  const u = t - sh.start;
  const show = force || (t >= HUD_START - 0.01 && sh.name !== 'cta');
  hud.style.opacity = show ? 1 : 0;
  const big = force ? 0 : sh.name === 'bye' ? ease(u / 0.4) : 0;
  hud.style.transform = `translateX(-50%) translateY(${big * 190}px) scale(${1 + big * 0.18})`;
  tiles.forEach((d, i) => {
    const filled = t >= FILL[i], k = clamp((t - FILL[i]) / 0.3), a = clamp((t - APPEAR[i]) / 0.25);
    const txt = filled ? EP.word[i] : '';
    if (d.textContent !== txt) d.textContent = txt;
    d.className = 'tile' + (filled ? ' on' : '') + (i === EP.n - 1 && filled ? ' new' : '');
    const pulse = (sh.name === 'party' || sh.name === 'reveal') && filled ? 1 + 0.08 * Math.sin(t * 8 + i) : 1;
    d.style.transform = `scale(${(filled ? lerp(1.6, 1, easeOut(k)) : Math.max(0.001, back(a))) * pulse})`;
    d.style.opacity = force ? 1 : a;
  });
}
function overlays(t, sh) {
  const u = t - sh.start;
  $('#title').style.opacity = t < TITLE_END ? 1 : 0; $('#title').style.transform = `scale(${1 + 0.03 * Math.sin(t * 5)})`;
  $('#sub').style.opacity = t < TITLE_END ? 1 : 0;
  $('#vignette').style.opacity = sh.name === 'glow' || sh.name === 'secret' ? clamp(u / 0.4) * 0.8 : 0;
  // a white flash on a few cuts
  const flashCuts = ['foxOut', 'slate', 'roof', 'reveal', 'cta'].filter(n => shot(n)).map(n => shot(n).start);
  let f = 0; for (const c of flashCuts) if (t >= c && t < c + 0.25) f = 0.7 * (1 - (t - c) / 0.25);
  if (sh.name === 'foxOut') { const t0 = hitT('foxOut'); if (t > t0 - 0.2 && t < t0 + 0.15) f = Math.max(f, 0.6 * (1 - Math.abs(t - t0) / 0.2)); }
  if (sh.name === 'party') { const t0 = hitT('party'); if (t > t0 - 0.1 && t < t0 + 0.3) f = Math.max(f, 0.6 * (1 - Math.abs(t - t0 - 0.05) / 0.25)); }
  $('#flash').style.opacity = f;
  const na = shot('noAds');
  const st = (el, at) => { const k = clamp((t - at) / 0.3); el.style.opacity = sh.name === 'noAds' && k > 0 ? 1 : 0; el.style.transform = `translateX(-50%) scale(${back(k)}) rotate(${el.id === 'st1' ? -4 : 3}deg)`; };
  st($('#st1'), na.start + 0.05); st($('#st2'), hitT('noAds'));
  const e = sh.name === 'cta' ? clamp(u / 0.35) : 0;
  $('#end').style.opacity = e; $('#cta').style.transform = `scale(${e > 0 ? back(clamp((u - 0.4) / 0.4)) * (1 + 0.04 * Math.sin(Math.max(0, u - 1) * 6)) : 0})`;
  $('#next').style.transform = `translateX(-50%) scale(${e > 0 ? back(clamp((u - 0.9) / 0.4)) : 0}) rotate(-2deg)`;
  drawHud(t, sh);
}

// ---------------------------------------------------------------- render
window.DURATION = S.duration;
window.renderAt = (t) => {
  const sh = shotAt(t); shake = 0;
  SHOT[sh.name](t, t - sh.start, sh.end - sh.start);
  clouds.forEach((c, i) => { c.position.x = ((i * 47 + t * 1.5) % 360) - 180; });
  if (scene === town) { moveTraffic(t); if (C.snow) snowfall(t); }
  if (shake) { const r = rand(Math.floor(t * 60)); camera.position.x += (r() - .5) * shake * 2; camera.position.y += (r() - .5) * shake * 2; }
  renderer.render(scene, camera);
  captions(t); overlays(t, sh);
};
window.ready = Promise.all([document.fonts.ready, ...loads]).then(() => {
  TEX.qr.redraw(); TEX.next.redraw(); TEX.stars.redraw(); Object.values(tileTexs).forEach(x => x.redraw()); phoneTex.redraw(); window.renderAt(0); return true;
});
// the thumbnail: the fox flying over the city, the kid cheering, the letters so far; inside TikTok's 3:4 grid crop
function coverShot() {
  resetTown(); sunAt(LM.x, 0, LM.z + 50); foxTo(town); to(town, kid); trafficOff = true; moveTraffic(3);
  const cam = V3(LM.x - 16, 4, LM.z + 66), look = V3(LM.x, Math.min(LMH * 0.45, 42), LM.z);
  setCam(cam, look, LMH > 120 ? 66 : 58); camera.updateMatrixWorld();
  const ray = (x, y) => V3(x, y, 0.5).unproject(camera).sub(cam).normalize();
  const fp = cam.clone().addScaledVector(ray(0.2, -0.3), 20), fy = fp.y - 4;
  foxPose(fox, { x: fp.x, y: fy, z: fp.z, ry: Math.atan2(cam.x - fp.x, cam.z - fp.z) + 0.3, armL: 2.6, armR: 2.6, fwdL: 0.2, fwdR: 0.2, face: 'happy', scale: 1.3, legs: 0.5, spin: -0.12, tail: 0.5 });
  const kp = cam.clone().addScaledVector(ray(-0.5, -0.6), 10.5);
  pose(kid, { x: kp.x, y: 0, z: kp.z, ry: Math.atan2(cam.x - kp.x, cam.z - kp.z) + 0.4, face: 'wow', armL: 2.7, armR: 2.4, nod: -0.3 });
  const back_ = ray(-0.5, -0.45);
  trail.forEach((s, i) => { const k = i / trail.length; s.visible = true; const q = fp.clone().lerp(cam.clone().addScaledVector(back_, 26), k * 0.9); q.y = fy + 2 + (q.y - fp.y) ; s.position.copy(q); const sc = 2.2 * (1 - k); s.scale.set(sc, sc, 1); });
  if (C.snow) snowfall(2);
  renderer.render(town, camera);
}
window.thumb = (t) => {
  window.renderAt(t); if (t < 0) coverShot();
  $('#cap').innerHTML = ''; $('#vignette').style.opacity = 0; $('#flash').style.opacity = 0; $('#end').style.opacity = 0;
  ['#st1', '#st2'].forEach(s => { $(s).style.opacity = 0; });
  Object.assign($('#title').style, { opacity: 1, transform: 'none', top: '290px', fontSize: '124px' });
  Object.assign($('#sub').style, { opacity: 1, top: '575px' });
  drawHud(1e9, shots[shots.length - 2], { force: true }); Object.assign(hud.style, { top: '690px', transform: 'translateX(-50%) scale(1.05)' });
};
if (location.hash.includes('play')) window.ready.then(() => { const t0 = performance.now(); const loop = () => { window.renderAt(((performance.now() - t0) / 1000) % S.duration); requestAnimationFrame(loop); }; loop(); });
