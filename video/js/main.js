// The film: builds the sets, then exposes window.renderAt(seconds), a pure function of time.
// GSAP holds the keyframed moves on one paused timeline; tick() adds what is computed per frame
// (lip-sync, captions, blinks, confetti, the finger on the phone).

const OFF = 0.35;                 // the voice starts this long after the first frame
const VO = VOICES[LANG];

// Every cue below is written in seconds of the French voice. V() moves it onto the voice in use:
// both voices have the same captions, so their starts and ends (and their words, where a caption has
// as many words in both) are matching points, and a cue between two of them keeps its place in between.
function makeWarp(src, dst) {
  const pts = [[0, 0]];
  src.forEach((g, i) => {
    const h = dst[i];
    if (g.length === h.length) g.forEach((w, k) => pts.push([w[1], h[k][1]]));
    else pts.push([g[0][1], h[0][1]]);
    pts.push([g[g.length - 1][2], h[h.length - 1][2]]);
  });
  const P = pts.sort((a, b) => a[0] - b[0]).filter((p, i, a) => i === 0 || (p[0] > a[i - 1][0] && p[1] > a[i - 1][1]));
  return (t) => {
    if (t >= P[P.length - 1][0]) return t - P[P.length - 1][0] + P[P.length - 1][1];
    let i = 1; while (P[i][0] < t) i++;
    const [a0, b0] = P[i - 1], [a1, b1] = P[i];
    return b0 + (t - a0) * (b1 - b0) / (a1 - a0);
  };
}
// Another cut of the film (VO.map): the timeline stays in French-voice seconds, and each frame shows the
// master time that VO.map gives for the voice time. FILM(t) is that master time, on the film's clock.
const SEGS = VO.map;
function filmAt(vt) {
  if (!SEGS) return vt;
  const s = SEGS.find((s, i) => i === SEGS.length - 1 || vt < s[s.length - 1][0]);
  if (vt <= s[0][0]) return s[0][1] - (s[0][0] - vt);
  if (vt >= s[s.length - 1][0]) return s[s.length - 1][1] + vt - s[s.length - 1][0];
  let i = 1; while (s[i][0] < vt) i++;
  const [a0, b0] = s[i - 1], [a1, b1] = s[i];
  return b0 + (vt - a0) * (b1 - b0) / (a1 - a0);
}
function voiceAt(m) {          // the inverse, for the length of the film
  for (const s of SEGS) for (let i = 1; i < s.length; i++) if (s[i - 1][1] <= m && m <= s[i][1])
    return s[i - 1][0] + (m - s[i - 1][1]) * (s[i][0] - s[i - 1][0]) / (s[i][1] - s[i - 1][1]);
  const s = SEGS[SEGS.length - 1]; return s[s.length - 1][0] + m - s[s.length - 1][1];
}
const FILM = (t) => filmAt(t - OFF) + OFF;
const WARP = SEGS ? (t) => t : makeWarp(VOICES.fr.groups, VO.groups);
const V = (frenchVoiceSeconds) => WARP(frenchVoiceSeconds) + OFF;
const END = 47.9;                 // the film's last frame, in seconds of the French voice
const DURATION = Math.round((SEGS ? voiceAt(END) + OFF : V(END)) * 10) / 10;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- sets
const BUNT = ['#1C8FD6', '#FFC53D', '#22A447', '#E04A37', '#8A57E8', '#FF8A3D'];
for (const svg of $$('.bunting')) {
  let s = '<path d="M-10 26 Q540 150 1090 26" fill="none" stroke="#C9A77C" stroke-width="5"/>';
  for (let i = 0; i < 11; i++) {
    const u = (i + 0.5) / 11, x = -10 + 1100 * u, y = 26 + 124 * 2 * u * (1 - u) - 2;
    const a = Math.atan2(124 * 2 * (1 - 2 * u), 1100) * 180 / Math.PI;
    s += `<path transform="translate(${x} ${y}) rotate(${a})" d="M-36 0 H36 L0 62 Z" fill="${BUNT[i % 6]}" stroke="${BUNT[i % 6]}" stroke-width="6" stroke-linejoin="round"/>`;
  }
  svg.innerHTML = s;
}

$('#s1svg').innerHTML = `
  <ellipse cx="540" cy="1760" rx="560" ry="56" fill="#1E2B45" opacity=".10"/>
  <g transform="translate(540 1565)">${sofaFront()}</g>
  <g transform="translate(848 1512) rotate(14)"><rect x="-74" y="-74" width="148" height="148" rx="40" fill="#FFC53D"/><rect x="-74" y="-74" width="148" height="148" rx="40" fill="none" stroke="#F0B429" stroke-width="8"/></g>
  <g transform="translate(400 1570)">${personFront('papaF', 'adult', CAST.papa)}</g>
  <g transform="translate(676 1570)">${personFront('leaF', 'kid', CAST.lea)}</g>`;

$('#plant').innerHTML = `
  <g transform="translate(1024 876)">
    <path d="M0 0 Q-58 -70 -34 -150 Q8 -92 0 0Z" fill="#22A447"/><path d="M0 0 Q52 -84 30 -176 Q-14 -100 0 0Z" fill="#2DB957"/>
    <path d="M0 0 Q-10 -110 -4 -206 Q26 -110 0 0Z" fill="#17803A"/>
    <path d="M-40 -6 H40 L30 62 H-30 Z" fill="#E06A1F"/><rect x="-46" y="-16" width="92" height="22" rx="8" fill="#F0823A"/>
  </g>`;

$('#roomsvg').innerHTML = `
  <g id="family">
    <g transform="translate(868 1338)">${personBack('papaB', 'adult', CAST.papa)}</g>
    <g transform="translate(640 1376)">${personBack('leaB', 'kid', CAST.lea)}</g>
    <rect x="-40" y="1412" width="1160" height="600" rx="70" fill="${SOFA.back}"/>
    <rect x="-40" y="1412" width="1160" height="40" rx="20" fill="${SOFA.cushion}"/>
    <path d="M-40 1500 H1120 M370 1452 V1500 M740 1452 V1500" stroke="${SOFA.arm}" stroke-width="6"/>
    <path d="M370 1500 V2000 M740 1500 V2000" stroke="${SOFA.arm}" stroke-width="6" opacity=".6"/>
    <g transform="translate(150 1404) rotate(-3)"><rect x="-110" y="0" width="220" height="250" rx="26" fill="#FFC53D"/><path d="M-110 70 H110 M-110 130 H110 M-110 190 H110" stroke="#fff" stroke-width="14" opacity=".7"/></g>
  </g>`;

$('#peeksvg').innerHTML = `
  <g transform="translate(424 1516)">${personFront('papaP', 'adult', CAST.papa)}</g>
  <g transform="translate(770 1522)">${personFront('mamanP', 'adult', CAST.maman)}</g>`;
const fingers = (x, col) => [0, 1, 2, 3].map(i => `<rect x="${x + i * 27}" y="1268" width="23" height="50" rx="11.5" fill="${col}"/>`).join('');
$('#handsvg').innerHTML = `<g id="hands">${fingers(292, CAST.papa.skin)}${fingers(446, CAST.papa.skin)}${fingers(640, CAST.maman.skin)}${fingers(792, CAST.maman.skin)}</g>`;

$('#endsvg').innerHTML = `
  <g transform="translate(250 1745)">${personFront('papaE', 'adult', CAST.papa)}</g>
  <g transform="translate(816 1752)">${personFront('mamanE', 'adult', CAST.maman)}</g>
  <g transform="translate(540 1760) scale(1.06)">${personFront('leaE', 'kid', CAST.lea)}</g>`;

$('#etitle').innerHTML = [...'Petits Savants'].map(c => `<span>${c}</span>`).join('');
$('#host').innerHTML = foxSVG('fox');

// class badges, 4 per row
const KLASS = [['TPS', '#8A57E8'], ['PS', '#1C8FD6'], ['MS', '#22A447'], ['GS', '#FF8A3D'], ['CP', '#E04A37'], ['CE1', '#136CA6'], ['CE2', '#17803A']];
$('#w-klass').innerHTML = KLASS.map(([n, c], i) =>
  `<div class="widget klass" style="left:${60 + (i % 4) * 102.6}px;top:${1292 + Math.floor(i / 4) * 100}px;width:92px;height:84px;font-size:${n.length > 2 ? 31 : 36}px;background:${c}">${n}</div>`).join('');

// a QR-looking pattern (random modules: it is a drawing, it does not scan)
function qr(svg, seed) {
  const r = rng(seed), N = 25; let s = '';
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" rx="1.6" fill="#1E2B45"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx=".9" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".6" fill="#1E2B45"/>`;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const inFinder = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
    if (!inFinder && r() < 0.48) s += `<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="#1E2B45"/>`;
  }
  svg.innerHTML = s + finder(0, 0) + finder(18, 0) + finder(0, 18);
}
qr($('#qr1'), 7); qr($('#qr2'), 7);

// overlays drawn over the screenshots, in screenshot pixels (1920 × 1080)
const ring = (x, y, w, h, rx, cls, col = '#FFC53D', sw = 12) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
const cardX = (i) => 606 + 378 * (i - 2);     // left edge of answer card i (1 to 4) when it is not focused
const focus = (i) => `<g class="fo" id="fo${i}">
  <rect x="${cardX(i) - 24}" y="496" width="378" height="308" rx="52" fill="none" stroke="#1E2B45" stroke-width="12"/>
  <rect x="${cardX(i) - 12}" y="508" width="354" height="284" rx="42" fill="none" stroke="#FFC53D" stroke-width="12"/>
  <rect x="${cardX(i) + 21}" y="540" width="56" height="58" rx="14" fill="#FFC53D"/>
  <text x="${cardX(i) + 49}" y="582" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="36" fill="#1E2B45">${i}</text></g>`;
const L_GUIDE = 'M974 325 H1006 Q1028 325 1028 347 V600 H1171 Q1193 600 1193 622 V643 Q1193 665 1171 665 H974 Q952 665 952 643 V347 Q952 325 974 325 Z';
$('#ov').innerHTML = `
  <defs><clipPath id="cp1"><rect x="188" y="482" width="410" height="336"/></clipPath></defs>
  <g id="ov-lecon">
    ${[460, 717, 975, 1233].map((x, i) => ring(x - 2, 403, 232, 234, 36, 'lr')).join('')}
    <circle id="spk" cx="1434" cy="999" r="52" fill="none" stroke="#FFC53D" stroke-width="12"/>
  </g>
  <g id="ov-exo">
    <rect id="hide1" x="188" y="482" width="410" height="336" fill="#fff"/>
    <g id="patch1">
      <rect x="228" y="520" width="330" height="260" rx="30" fill="#D5E3F0"/><rect x="232" y="524" width="322" height="244" rx="26" fill="#fff"/>
      <rect x="250.500" y="541.500" width="55" height="57" rx="14" fill="#EEF7FF" stroke="#D5E3F0" stroke-width="3"/>
      <text x="278" y="582" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="36" fill="#4A5874">1</text>
      <text x="393" y="694" text-anchor="middle" font-family="Noto Color Emoji" font-size="128">⚽</text>
    </g>
    <g id="crop1" clip-path="url(#cp1)"><image href="${window.STR.shots || "../img/"}3-exercice.png" width="1920" height="1080"/></g>
    ${focus(2)}${focus(3)}${focus(4)}
    <g id="good">
      <rect x="${cardX(3) - 12}" y="508" width="354" height="284" rx="42" fill="rgba(34,164,71,.14)" stroke="#22A447" stroke-width="14"/>
      <circle cx="${cardX(3) + 318}" cy="528" r="44" fill="#22A447" stroke="#fff" stroke-width="8"/>
      <path d="M${cardX(3) + 298} 530 l15 15 l27 -30" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <rect id="pfill" x="515" y="72" width="244" height="36" rx="18" fill="#22A447"/>
  </g>
  <g id="ov-ecrit">
    <rect x="900" y="296" width="340" height="400" fill="#fff"/>
    <path d="${L_GUIDE}" fill="#E4EEF8" stroke="#8EA7C2" stroke-width="6" stroke-dasharray="24 16" stroke-linecap="round"/>
    <path id="tvstroke" d="M990 345 V632 H1165" fill="none" stroke="#1C8FD6" stroke-width="36" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="462 462"/>
  </g>
  <g id="ov-animal">${ring(1123, 263, 340, 192, 36, '', '#FFC53D', 14)}</g>
  <g id="ov-parents">${ring(1101, 284, 726, 66, 24, '', '#FFC53D', 12).replace('<rect', '<rect id="pr1"')}${ring(118, 392, 918, 274, 28, '', '#FFC53D', 12).replace('<rect', '<rect id="pr2"')}</g>`;

// the slate on the phone: the same letter, drawn with the finger
$('#slatesvg').innerHTML = `
  <g transform="translate(-351 -49.5) scale(.46)">
    <g transform="translate(70 0)"><path d="${L_GUIDE}" fill="#E4EEF8" stroke="#8EA7C2" stroke-width="7" stroke-dasharray="24 16" stroke-linecap="round"/>
    <path id="phstroke" d="M990 345 V632 H1165" fill="none" stroke="#1C8FD6" stroke-width="38" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="462 462"/></g>
  </g>`;
$('#finger').style.background = CAST.lea.skin;

// effects layer: confetti, flying stars
const fx = $('#fx');
const CONF = ['#E04A37', '#1C8FD6', '#FFC53D', '#22A447', '#8A57E8', '#FF8A3D', '#F472B6'];
const confetti = [];
{ const r = rng(42);
  for (let i = 0; i < 110; i++) {
    const el = document.createElement('div');
    const w = 16 + r() * 16, h = r() < 0.3 ? w : 9 + r() * 12;
    el.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;border-radius:${r() < 0.3 ? '50%' : '4px'};background:${CONF[i % CONF.length]};opacity:0`;
    fx.appendChild(el);
    confetti.push({ el, x: r() * 1080, delay: r() * 0.7, vy: 620 + r() * 620, amp: 26 + r() * 60, f: 1 + r() * 2, ph: r() * 6.28, rs: (r() - .5) * 900 });
  } }
const STAR = '<svg viewBox="0 0 24 24" width="70" height="70"><path d="M12 1.8l3 6.4 7 .9-5.1 4.9 1.3 7-6.2-3.4L5.8 21l1.3-7L2 9.1l7-.9z" fill="#FFC53D" stroke="#E0A21C" stroke-width="1.4" stroke-linejoin="round"/></svg>';
for (let i = 0; i < 6; i++) fx.insertAdjacentHTML('beforeend', `<div class="star fly">${STAR}</div>`);
for (let i = 0; i < 5; i++) fx.insertAdjacentHTML('beforeend', `<div class="star burst">${STAR}</div>`);
fx.insertAdjacentHTML('beforeend', '<div class="emo" id="sparkle" style="position:absolute;left:150px;top:742px;font-size:84px;line-height:1">✨</div>');

// ---------------------------------------------------------------- states (written each frame by tick)
const F = { y: 0, rot: 0, s: 1, aL: 0, aR: 0, head: 0, hat: 0 };       // the fox
const H = { y: 75, in: 340 };                                           // host offset: scene shift, entrance
const FRONT = { y: 0, lean: 0, head: 0, aL: 8, fL: -45, aR: -8, fR: 45, lid: 1, mouth: 0, look: 0, brow: 0 };
const BACK = { y: 0, lean: 0, head: 0, aL: 0, fL: 0, aR: 0, fR: 0 };
function person(id, base, kind, front, blink) {
  const el = $('#' + id), b = BUILD[kind];
  const pivot = front ? `0 ${b.HY + b.HR - 6}` : '0 -10';
  const q = (c) => $(c, el);
  return { s: { ...base }, front, b, pivot, blink,
    move: q('.p-move'), upper: q('.p-upper'), head: q('.p-head'), aL: q('.p-armL'), aR: q('.p-armR'), fL: q('.p-foreL'), fR: q('.p-foreR'),
    eyes: q('.p-eyes'), brows: q('.p-brows'), m: [q('.p-m0'), q('.p-m1'), q('.p-m2')] };
}
const P = {
  papaF: person('papaF', FRONT, 'adult', true, 0.3), leaF: person('leaF', FRONT, 'kid', true, 1.4),
  papaB: person('papaB', BACK, 'adult', false), leaB: person('leaB', BACK, 'kid', false),
  papaP: person('papaP', FRONT, 'adult', true, 0.9), mamanP: person('mamanP', FRONT, 'adult', true, 2.0),
  papaE: person('papaE', FRONT, 'adult', true, 0.5), mamanE: person('mamanE', FRONT, 'adult', true, 1.7), leaE: person('leaE', FRONT, 'kid', true, 1.1),
};
const S = { trace: 0, glow: 1, scan: 0, rb: [0, 0, 0, 0, 0], conf1: -1, conf2: -1 };

// ---------------------------------------------------------------- timeline
const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
const pop = (sel, t, o = {}) => tl.fromTo(sel, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .42, ease: 'back.out(1.9)', ...o }, t);
const away = (sel, t, o = {}) => tl.to(sel, { autoAlpha: 0, scale: .7, duration: .22, ease: 'power2.in', ...o }, t);
const pulse = (sel, t, sc = 1.14) => tl.to(sel, { scale: sc, duration: .13, yoyo: true, repeat: 1, ease: 'power1.inOut' }, t);
const hop = (o, t, h = 60, d = .4) => tl.to(o, { y: -h, duration: d / 2, ease: 'power2.out' }, t).to(o, { y: 0, duration: d / 2, ease: 'power2.in' }, t + d / 2);
const cheer = (p, t, d = 1.2) => { const s = p.s;
  tl.to(s, { aL: 158, fL: -14, aR: -158, fR: 14, duration: .25, ease: 'back.out(2)' }, t);
  for (let k = 0; k * .36 < d; k++) hop(s, t + k * .36, 22, .34);
  tl.to(s, { aL: p.front ? 8 : 0, fL: p.front ? -45 : 0, aR: p.front ? -8 : 0, fR: p.front ? 45 : 0, duration: .3, ease: 'power2.inOut' }, t + d); };
const wave = (o, key, t, n, up, down) => { tl.to(o, { [key]: up, duration: .2, ease: 'back.out(2)' }, t);
  for (let k = 0; k < n; k++) tl.to(o, { [key]: down, duration: .15, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t + .2 + k * .3); };
const ringIn = (sel, t, hold) => { tl.fromTo(sel, { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1, duration: .28, ease: 'back.out(2)' }, t);
  if (hold) tl.to(sel, { autoAlpha: 0, duration: .2 }, t + hold); };

let shot = null;
function screen(id, t) {
  const el = '#sh-' + id;
  tl.fromTo(el, { autoAlpha: 0, scale: 1.07 }, { autoAlpha: 1, scale: 1, duration: .32, immediateRender: false }, t);
  if (shot) tl.set(shot, { autoAlpha: 0 }, t + .34);
  shot = el;
}

gsap.set('.shot, #ov > g, #qrcard, #toast, .widget, #remote, #phone, #noinstall, #board, #hands, .fly, .burst, #sparkle, #brand, .floaty, #schoolglow', { autoAlpha: 0 });
gsap.set('#hide1, #patch1, #crop1, .fo, #good, #pfill, .lr, #spk, #ov-animal rect, #pr1, #pr2', { autoAlpha: 0 });
gsap.set('#end', { '--r': '0px' });
gsap.set('#peeksvg', { autoAlpha: 0 });
gsap.set('#flash', { autoAlpha: 0 });
gsap.set('#good, .fo, .lr, #spk, #pr1, #pr2, #ov-animal rect', { transformOrigin: '50% 50%' });
gsap.set('#pfill', { transformOrigin: '0% 50%' });
gsap.set('.dots u', { scaleX: 0 });

// ---- scene 1 · the hook (voice 0 → 4.9)
// the first frame is a cover that says it at once: school, on the TV. It leaves when "Psst, parents!" ends.
const coverOut = FILM(VO.groups[0][VO.groups[0].length - 1][2] + OFF);
tl.to('#ctitle', { y: -260, autoAlpha: 0, duration: .32, ease: 'power2.in' }, coverOut - .1);
tl.to('#ctv, #cstamp', { y: 420, scale: .6, autoAlpha: 0, duration: .34, ease: 'power2.in' }, coverOut - .1);
tl.to('#ctv', { scaleY: .02, duration: .12, ease: 'power2.in' }, coverOut + .1);
pop('#kicker', coverOut + .2, { duration: .4 });
Object.assign(P.leaF.s, { lid: .42, mouth: 1, lean: 5, head: 4 });
Object.assign(P.papaF.s, { mouth: 1, look: 6, brow: 1 });
tl.to(H, { in: 0, duration: .5, ease: 'back.out(1.5)' }, 0.02);
wave(F, 'aR', V(0.1), 2, -150, -112);
tl.to(F, { aR: 0, duration: .3 }, V(1.2));
tl.to(P.papaF.s, { look: -6, brow: -1, duration: .2 }, V(0.5)); hop(P.papaF.s, V(0.5), 16, .3);
tl.set(P.papaF.s, { mouth: 2 }, V(0.55)); tl.set(P.papaF.s, { mouth: 0 }, V(1.5));
tl.to(P.papaF.s, { head: -5, duration: .3 }, V(0.6));
// the hook is the 2nd and 3rd captions: one word of the title per spoken word
const hookWords = $$('#hook span'), hookAt = [...VO.groups[1], ...VO.groups[2]].map(w => FILM(w[1] + OFF));
if (hookWords.length !== hookAt.length) throw new Error('the hook needs one <span> per word of captions 2 and 3');
hookWords.forEach((w, i) => tl.fromTo(w, { autoAlpha: 0, y: 34, scale: .7 }, { autoAlpha: 1, y: 0, scale: 1, duration: .3, ease: 'back.out(2.2)' }, hookAt[i] - .06));
tl.fromTo('#under', { scaleX: 0 }, { scaleX: 1, duration: .45, ease: 'power3.out' }, V(4.35));
tl.to(S, { glow: 0, duration: .5 }, V(3.5)); tl.to('#schoolglow', { autoAlpha: 1, duration: .5 }, V(3.5));
$$('.floaty').forEach((f, i) => { pop(f, V(3.62) + i * .16, { ease: 'back.out(2.6)' }); tl.to(f, { y: -46 - i * 8, rotation: (i % 2 ? 9 : -9), duration: 1.3, ease: 'sine.out' }, V(3.62) + i * .16); });
tl.to(P.leaF.s, { lid: 1, lean: 0, head: 0, duration: .25 }, V(3.7)); tl.set(P.leaF.s, { mouth: 2 }, V(3.75));
cheer(P.leaF, V(4.0), .7);
tl.to(P.papaF.s, { look: 5, head: 3, duration: .25 }, V(3.9)); tl.to(P.papaF.s, { brow: -1 }, V(3.9));
hop(F, V(4.4), 46, .36);

// ---- to the TV room
tl.to('#s1', { x: -1080, duration: .44, ease: 'power3.inOut' }, V(4.76));
tl.fromTo('#room', { x: 1080 }, { x: 0, duration: .44, ease: 'power3.inOut' }, V(4.76));
tl.to(H, { y: 0, duration: .44, ease: 'power3.inOut' }, V(4.76));

// ---- scene 2 · who I am (5.1 → 11.05)
wave(F, 'aR', V(5.1), 3, -150, -112);
tl.fromTo('#screenin', { scaleY: .012, scaleX: .6, autoAlpha: 0 }, { scaleY: 1, scaleX: 1, autoAlpha: 1, duration: .34, ease: 'power3.out' }, V(5.3));
tl.set('#sh-home', { autoAlpha: 1 }, V(5.28)); shot = '#sh-home';
hop(P.leaB.s, V(5.5), 20, .32); tl.to(P.papaB.s, { head: -4, duration: .3 }, V(5.6)).to(P.papaB.s, { head: 0, duration: .4 }, V(6.6));
pop('#brand', V(6.2)); hop(F, V(6.32), 54, .4);
tl.to(F, { aR: -128, duration: .3 }, V(7.1));
pop('#w-prog', V(7.95));
$$('.klass').forEach((k, i) => pop(k, V([9.2, 9.38, 9.56, 9.74, 9.92, 10.12, 10.42][i]), { duration: .3 }));
pulse('.klass:first-child', V(9.5), 1.16); pulse('.klass:last-child', V(10.62), 1.22);
tl.to(F, { aR: 0, duration: .3 }, V(10.7));

// ---- scene 3 · a lesson, then exercises, with the remote (11.07 → 19.6)
away('#w-prog, .klass', V(10.86), { stagger: .015 });
screen('lecon', V(11.05)); tl.set('#ov-lecon', { autoAlpha: 1 }, V(11.1));
pop('#w-step1', V(11.1)); tl.to(F, { aR: -128, duration: .3 }, V(11.3));
$$('.lr').forEach((r, i) => ringIn(r, V(12.72 + i * .17), .5));
ringIn('#spk', V(13.6), .75); pulse('#w-step1 .emo', V(13.7), 1.5);
tl.to(P.leaB.s, { head: 6, duration: .3 }, V(12.9)).to(P.leaB.s, { head: 0, duration: .3 }, V(14.0));
screen('exo', V(14.46)); tl.set('#ov-lecon', { autoAlpha: 0 }, V(14.5)); tl.set('#ov-exo', { autoAlpha: 1 }, V(14.5));
pop('#w-step2', V(14.5)); tl.to('.dots u', { scaleX: 1, duration: .16, stagger: .13, ease: 'none' }, V(15.12));
away('#w-step1, #w-step2', V(15.98), { x: -60 });
tl.to(F, { aR: 0, duration: .3 }, V(16.0));
tl.fromTo('#remote', { y: 900, rotation: 14, autoAlpha: 1 }, { y: 0, rotation: -5, duration: .55, ease: 'back.out(1.2)' }, V(16.14));
const press = (i, t) => { tl.to(S.rb, { [i]: 1, duration: .08 }, t).to(S.rb, { [i]: 0, duration: .3 }, t + .3); pulse('#rb' + i, t, .88); };
const focusOn = (i, t) => { tl.set('.fo', { autoAlpha: 0 }, t); tl.set('#hide1, #patch1', { autoAlpha: i === 1 ? 0 : 1 }, t);
  if (i > 1) tl.fromTo('#fo' + i, { autoAlpha: 0, scale: 1.12 }, { autoAlpha: 1, scale: 1, duration: .16 }, t); };
press(1, V(17.84)); press(2, V(18.2)); focusOn(2, V(18.24)); press(3, V(18.6)); focusOn(3, V(18.64)); press(4, V(19.08)); focusOn(4, V(19.12));

// ---- scene 4 · a mistake is fine (19.7 → 22.85)
focusOn(1, V(19.72));
press(1, V(20.02));
tl.set('#hide1, #crop1', { autoAlpha: 1 }, V(20.08));
tl.fromTo('#crop1', { x: 0 }, { x: 16, duration: .06, yoyo: true, repeat: 5, ease: 'sine.inOut' }, V(20.1)); tl.set('#crop1', { x: 0 }, V(20.5));
pop('#toast', V(20.36)); tl.to(P.leaB.s, { head: -7, duration: .2 }, V(20.2)).to(P.leaB.s, { head: 0, duration: .3 }, V(21.1));
away('#toast', V(21.2)); tl.set('#crop1', { autoAlpha: 0 }, V(21.3));
focusOn(3, V(21.3)); press(3, V(21.56));
tl.set('.fo', { autoAlpha: 0 }, V(21.66)); pop('#good', V(21.66), { duration: .3 });
tl.fromTo('#pfill', { autoAlpha: 1, scaleX: 0 }, { scaleX: 1, duration: .5 }, V(21.8));
$$('.burst').forEach((s, i) => { const a = -Math.PI / 2 + (i - 2) * .55;
  tl.fromTo(s, { x: 80 + 1149 * .479, y: 265 + 650 * .479, scale: .2, autoAlpha: 1, rotation: 0 },
    { x: 80 + 1149 * .479 + Math.cos(a) * 190, y: 265 + 650 * .479 + Math.sin(a) * 190, scale: 1, rotation: 140, duration: .55, ease: 'power3.out', immediateRender: false }, V(21.68));
  tl.to(s, { autoAlpha: 0, scale: .4, duration: .25 }, V(22.2)); });
cheer(P.leaB, V(21.72), .9); hop(F, V(21.74), 50, .36); tl.to(P.papaB.s, { head: 5, duration: .2, yoyo: true, repeat: 3 }, V(21.8));

// ---- scene 5 · the phone is the slate (22.94 → 28.35)
tl.to('#remote', { y: 900, rotation: 12, duration: .36, ease: 'power2.in' }, V(22.8));
screen('ecrit', V(22.94)); tl.set('#ov-exo', { autoAlpha: 0 }, V(23.0)); tl.set('#ov-ecrit', { autoAlpha: 1 }, V(22.98));
tl.fromTo('#phone', { y: 900, rotation: -14, autoAlpha: 1 }, { y: 0, rotation: -4, duration: .55, ease: 'back.out(1.2)' }, V(23.2));
tl.set('#finger', { autoAlpha: 0 }, 0);
pop('#qrcard', V(23.74), { duration: .34 });
tl.to(F, { aR: -128, duration: .3 }, V(23.8)).to(F, { aR: 0, duration: .3 }, V(25.0));
tl.fromTo('#flash', { autoAlpha: 1 }, { autoAlpha: 0, duration: .45, immediateRender: false }, V(25.2)); tl.set('#cam', { autoAlpha: 0 }, V(25.2));
away('#qrcard', V(25.2)); pulse('#phone', V(25.2), 1.07); hop(F, V(25.2), 56, .36);
tl.fromTo('#finger', { autoAlpha: 0 }, { autoAlpha: 1, duration: .2, immediateRender: false }, V(25.5));
tl.to(S, { trace: .62, duration: .85, ease: 'sine.inOut' }, V(25.72)).to(S, { trace: 1, duration: .62, ease: 'sine.inOut' }, V(26.66));
tl.to(P.leaB.s, { head: -8, lean: -3, duration: .4 }, V(25.4));
tl.to('#finger', { autoAlpha: 0, duration: .2 }, V(27.36));
pop('#noinstall', V(27.44), { rotation: -4 });
tl.to(P.leaB.s, { head: 0, lean: 0, duration: .3 }, V(27.9));

// ---- scene 6 · rewards (28.4 → 33.2)
tl.to('#phone', { y: 900, rotation: -12, duration: .36, ease: 'power2.in' }, V(28.22)); away('#noinstall', V(28.22));
screen('bravo', V(28.38)); tl.set('#ov-ecrit', { autoAlpha: 0 }, V(28.42));
tl.set(S, { conf1: V(28.44) }, 0);
cheer(P.leaB, V(28.5), 1.9); cheer(P.papaB, V(28.62), 1.7);
tl.to(F, { aL: 150, aR: -150, duration: .2 }, V(29.7)); hop(F, V(29.74), 190, .56); hop(F, V(30.3), 70, .34);
tl.to(F, { rot: 0, duration: .01 }, V(29.74));
tl.to(F, { aL: 0, aR: 0, duration: .3 }, V(30.66));
screen('animal', V(30.6)); tl.set('#ov-animal', { autoAlpha: 1 }, V(30.64));
$$('.fly').forEach((s, i) => {
  const t0 = V(31.06) + i * .1, sx = 80 + 1590 * .479, sy = 265 + 107 * .479;
  tl.fromTo(s, { x: sx, y: sy, scale: .3, autoAlpha: 1, rotation: 0 }, { x: sx - 150 - i * 20, y: sy + 330, scale: 1.1, rotation: -200, duration: .4, ease: 'power1.out', immediateRender: false }, t0);
  tl.to(s, { x: 178, y: 900, scale: .5, rotation: -420, duration: .42, ease: 'power2.in' }, t0 + .4); tl.set(s, { autoAlpha: 0 }, t0 + .83);
  hop(F, t0 + .8, 14, .14); });
tl.to(P.leaB.s, { aR: -150, fR: -30, duration: .3, ease: 'back.out(2)' }, V(31.7)).to(P.leaB.s, { aR: 0, fR: 0, duration: .3 }, V(33.0));
ringIn('#ov-animal rect', V(32.2), 0);
tl.to(F, { hat: 1, duration: .45, ease: 'back.out(2.6)' }, V(32.74)); hop(F, V(32.74), 60, .4);
pop('#sparkle', V(32.78)); tl.to('#sparkle', { autoAlpha: 0, y: -40, duration: .4 }, V(33.3));

// ---- scene 7 · for parents (33.27 → 39.12)
tl.to('#family', { y: 760, duration: .45, ease: 'power2.in' }, V(33.1));
screen('parents', V(33.27)); tl.set('#ov-animal', { autoAlpha: 0 }, V(33.3)); tl.set('#ov-parents', { autoAlpha: 1 }, V(33.3));
tl.fromTo('#board', { y: 760, autoAlpha: 1 }, { y: 0, duration: .5, ease: 'back.out(1.1)' }, V(33.36));
gsap.set('.feat', { autoAlpha: 0 }); tl.set('#peeksvg', { autoAlpha: 1 }, V(33.3));
// the parents carry the board in: same move as the board
Object.assign(P.papaP.s, { y: 760, aL: 0, fL: 0, aR: 0, fR: 0 }); Object.assign(P.mamanP.s, { y: 760, aL: 0, fL: 0, aR: 0, fR: 0 });
tl.to([P.papaP.s, P.mamanP.s], { y: 0, duration: .5, ease: 'back.out(1.1)' }, V(33.36));
tl.fromTo('#hands', { y: 760, autoAlpha: 1 }, { y: 0, duration: .5, ease: 'back.out(1.1)' }, V(33.36));
hop(P.papaP.s, V(33.95), 18, .3); hop(P.mamanP.s, V(34.08), 18, .3);
[[34.0, '#f1'], [35.38, '#f2'], [36.86, '#f3'], [37.66, '#f4']].forEach(([t, f]) => { pop(f, V(t)); pulse(f + ' i', V(t) + .3, 1.2); });
ringIn('#pr1', V(34.1), 1.15); ringIn('#pr2', V(35.45), 1.2);
tl.to(P.papaP.s, { look: 5, duration: .2 }, V(34.3)).to(P.papaP.s, { look: 0, duration: .2 }, V(35.2));
tl.to(P.mamanP.s, { look: -5, duration: .2 }, V(35.6)).to(P.mamanP.s, { look: 0, duration: .2 }, V(36.6));
tl.set(P.mamanP.s, { mouth: 2 }, V(36.9)); tl.set(P.papaP.s, { mouth: 2 }, V(37.7));
hop(P.mamanP.s, V(36.9), 14, .3); hop(P.papaP.s, V(37.7), 14, .3);
tl.to(F, { aR: -128, duration: .3 }, V(34.0)).to(F, { aR: 0, duration: .3 }, V(36.7));
hop(F, V(36.9), 40, .32);

// ---- scene 8 · the end card (39.26 → end)
tl.to('#end', { '--r': '1500px', duration: .62, ease: 'power2.inOut' }, V(39.06));
pop('#eicon', V(39.28));
tl.fromTo('#etitle span', { autoAlpha: 0, y: 60, scale: .5 }, { autoAlpha: 1, y: 0, scale: 1, duration: .34, ease: 'back.out(2.2)', stagger: .028 }, V(39.3));
tl.fromTo('#etag', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .35 }, V(39.75));
gsap.set('.echip, #ecta, #eandroid', { autoAlpha: 0 });
pop('#ec1', V(40.0)); pop('#ec2', V(41.3)); pop('#ec3', V(42.5));
pop('#ecta', V(43.95)); pop('#eandroid', V(43.95) + .18); tl.set(S, { conf2: V(43.99) }, 0);
for (let k = 0; k < 4; k++) pulse('#ecta', V(44.75) + k * .62, 1.05);
['papaE', 'mamanE', 'leaE'].forEach((n, i) => { P[n].s.y = 620; tl.to(P[n].s, { y: 0, duration: .55, ease: 'back.out(1.4)' }, V(39.5) + i * .12); P[n].s.mouth = 2; });
tl.fromTo('#end .sun', { y: 420 }, { y: 0, duration: .6, ease: 'back.out(1.2)' }, V(39.3));
for (let k = 0; k < 9; k++) {
  const t = V(40.3) + k * .74;
  tl.to(P.papaE.s, { aR: -158, fR: 24, duration: .25 }, t).to(P.papaE.s, { fR: -10, duration: .22, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t + .25);
  tl.to(P.mamanE.s, { aL: 158, fL: -24, duration: .25 }, t + .1).to(P.mamanE.s, { fL: 10, duration: .22, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t + .35);
}
cheer(P.leaE, V(40.2), 1.3); cheer(P.leaE, V(42.4), 1.1); cheer(P.leaE, V(44.05), 2.6);
hop(F, V(40.02), 50, .34); hop(F, V(42.5), 50, .34); hop(F, V(43.99), 120, .5);
wave(F, 'aR', V(44.25), 7, -150, -112);

// ---------------------------------------------------------------- per-frame work
const fox = { all: $('#fox .f-all'), tail: $('#fox .f-tail'), aL: $('#fox .f-armL'), aR: $('#fox .f-armR'), head: $('#fox .f-head'),
  eyes: $('#fox .f-eyes'), smile: $('#fox .f-smile'), mouth: $('#fox .f-mouth'), hat: $('#fox .f-hat'), shadow: $('#fox .f-shadow') };
const host = $('#host'), bubble = $('#bubble'), rehookEl = $('#rehook'), rehookCard = $('#rehook .card');
const groups = VO.groups.map(g => ({ words: g, start: g[0][1], end: g[g.length - 1][2] }));
let shown = -1;

function mouthOpen(vt) {
  if (vt < 0 || vt > VO.duration) return 0;
  const i = vt * VO.envRate, e = (k) => VO.env[clamp(Math.round(k), 0, VO.env.length - 1)];
  const v = (e(i - 1) + 2 * e(i) + e(i + 1)) / 4;
  return clamp((v - 0.07) / 0.5) ** 0.75;
}
const blinkAt = (t, phase) => { const u = (t + phase) % 2.9; return u < 0.13 ? Math.abs(u - 0.065) / 0.065 : 1; };

function applyPerson(p, t) {
  const s = p.s;
  p.move.setAttribute('transform', `translate(0 ${s.y})`);
  p.upper.setAttribute('transform', `rotate(${s.lean})`);
  p.head.setAttribute('transform', `rotate(${s.head} ${p.pivot})`);
  p.aL.setAttribute('transform', `rotate(${s.aL})`); p.fL.setAttribute('transform', `rotate(${s.fL})`);
  p.aR.setAttribute('transform', `rotate(${s.aR})`); p.fR.setAttribute('transform', `rotate(${s.fR})`);
  if (!p.front) return;
  const ey = p.b.HY + 6, k = Math.min(s.lid, blinkAt(t, p.blink));
  p.eyes.setAttribute('transform', `translate(${s.look} ${ey}) scale(1 ${Math.max(.08, k)}) translate(0 ${-ey})`);
  p.brows.setAttribute('transform', `translate(${s.look * .4} ${-s.brow * -5})`);
  const m = Math.round(s.mouth); p.m.forEach((el, i) => el.setAttribute('visibility', i === m ? 'visible' : 'hidden'));
}

function tick(t, ft) {
  const vt = t - OFF, fvt = ft - OFF;     // voice time (captions, lips) and film time (the timeline's effects)

  // captions in the speech bubble
  let gi = -1;
  for (let i = 0; i < groups.length; i++) {
    const next = i + 1 < groups.length ? groups[i + 1].start : Infinity;
    if (vt >= groups[i].start - 0.06 && vt < Math.min(next - 0.06, groups[i].end + 0.7)) gi = i;
  }
  if (gi !== shown) {
    shown = gi;
    bubble.innerHTML = gi < 0 ? '' : groups[gi].words.map(w => `<span>${w[0].replace(/ ([!?:])/g, ' $1')}</span>`).join(' ');
  }
  if (gi < 0) bubble.style.visibility = 'hidden';
  else {
    const g = groups[gi], spans = bubble.children;
    g.words.forEach((w, i) => {
      const nextStart = i + 1 < g.words.length ? g.words[i + 1][1] : Infinity;
      spans[i].className = vt >= w[1] - 0.03 && vt < nextStart - 0.03 ? 'now' : vt >= w[1] - 0.03 ? 'said' : '';
    });
    const k = prog(vt, g.start - 0.06, g.start + 0.1), sc = 0.86 + 0.14 * (1 - (1 - k) ** 3);
    bubble.style.visibility = 'visible';
    bubble.style.transform = `translateY(${H.y}px) translateY(-50%) scale(${sc})`;
  }

  // the fox
  const open = mouthOpen(vt), talking = open > 0.06;
  const bob = Math.sin(t * 5.2) * 3 + open * 5;
  host.style.transform = `translate(0px, ${H.y + H.in + F.y}px) rotate(${F.rot}deg) scale(${F.s})`;
  fox.shadow.setAttribute('transform', `translate(0 ${-F.y * 1.35}) translate(200 486) scale(${clamp(1 + F.y / 420, .45, 1)}) translate(-200 -486)`);
  fox.all.setAttribute('transform', `translate(0 ${-bob * .3})`);
  fox.head.setAttribute('transform', `translate(0 ${-bob}) rotate(${F.head + Math.sin(t * 2.3) * 2.2 + (talking ? Math.sin(t * 9) * 1.4 : 0)} 200 290)`);
  fox.tail.setAttribute('transform', `rotate(${Math.sin(t * 3.4) * 7} 262 418)`);
  fox.aL.setAttribute('transform', `rotate(${F.aL + Math.sin(t * 2.6) * 4} 122 338)`);
  fox.aR.setAttribute('transform', `rotate(${F.aR - Math.sin(t * 2.6 + 1) * 4} 278 338)`);
  fox.eyes.setAttribute('transform', `translate(0 187) scale(1 ${Math.max(.08, blinkAt(t, 0))}) translate(0 -187)`);
  fox.smile.setAttribute('visibility', talking ? 'hidden' : 'visible');
  fox.mouth.setAttribute('visibility', talking ? 'visible' : 'hidden');
  fox.mouth.setAttribute('transform', `translate(200 272) scale(${0.8 + open * 0.3} ${0.25 + open * 0.95})`);
  fox.hat.setAttribute('visibility', F.hat > 0.01 ? 'visible' : 'hidden');
  fox.hat.setAttribute('transform', `translate(200 84) scale(${F.hat}) translate(-200 -84)`);

  for (const k in P) applyPerson(P[k], t);

  // the TV light on the family, in the hook
  $('#tvglow').style.opacity = S.glow * (0.62 + 0.2 * Math.sin(t * 13) * Math.sin(t * 5.1) + 0.12 * Math.sin(t * 31));

  // remote buttons
  for (let i = 1; i <= 4; i++) $('#rb' + i + ' u').style.opacity = S.rb[i];

  // scanning line, then the letter traced with the finger
  $('#cam .line').style.transform = `translateY(${118 * (1 - Math.cos((fvt - 23.3) * 5.2))}px)`;
  const off = 462 * (1 - S.trace);
  $('#tvstroke').setAttribute('stroke-dashoffset', off); $('#phstroke').setAttribute('stroke-dashoffset', off);
  const d = 462 * S.trace, px = d < 287 ? 990 : 990 + (d - 287), py = d < 287 ? 345 + d : 632;
  const fxp = (px + 70) * .46 - 351, fyp = py * .46 - 49.5;
  $('#finger').style.transform = `translate(${fxp - 27}px, ${fyp - 14}px) rotate(-20deg)`;

  // the rehook: a white flash, the set punches in, a sticker slams down and wobbles until the line is said
  if (VO.rehook) {
    const [a, b] = VO.rehook, k = vt - a, on = k >= -0.05 && vt <= b + 0.3;
    rehookEl.style.visibility = on ? 'visible' : 'hidden';
    $('#room').style.scale = k >= 0 && k < 1.2 ? 1 + 0.06 * Math.exp(-k * 5) * Math.cos(k * 9) : '';
    if (on) {
      const kin = clamp((k + 0.05) / 0.22), out = clamp((vt - b - 0.1) / 0.2);
      const sc = (0.35 + 0.65 * (1 + 2.2 * (kin - 1) ** 3 + 1.2 * (kin - 1) ** 2)) * (1 - 0.6 * out);
      rehookCard.style.transform = `rotate(${-5 + Math.sin(k * 7) * 2.5}deg) scale(${sc + Math.sin(k * 11) * 0.015 * (1 - out)})`;
      rehookCard.style.opacity = 1 - out;
      rehookEl.querySelector('.flash').style.opacity = 0.85 * (1 - clamp((k + 0.05) / 0.3));
    }
  }

  // confetti
  for (const c of confetti) {
    let lt = -1;
    for (const c0 of [S.conf1, S.conf2]) if (c0 >= 0 && ft >= c0 + c.delay && ft < c0 + c.delay + 3.4) lt = ft - c0 - c.delay;
    if (lt < 0) { c.el.style.opacity = 0; continue; }
    const y = -60 + c.vy * lt + 120 * lt * lt;
    c.el.style.opacity = y > 2000 ? 0 : 1;
    c.el.style.transform = `translate(${c.x + Math.sin(lt * c.f * 3 + c.ph) * c.amp}px, ${y}px) rotate(${c.rs * lt}deg) scaleY(${Math.cos(lt * c.f * 4 + c.ph)})`;
  }
}

window.DURATION = DURATION;
window.FPS = 30;
window.renderAt = (t) => { const ft = FILM(t); tl.seek(ft, false); tick(t, ft); };
// the yellow line goes under the highlighted words of the hook's last line
function placeUnder() {
  const hook = $('#hook'), hl = $$('#hook .hl');
  const top = Math.max(...hl.map(e => e.offsetTop)), last = hl.filter(e => e.offsetTop === top);
  const left = Math.min(...last.map(e => e.offsetLeft)), right = Math.max(...last.map(e => e.offsetLeft + e.offsetWidth));
  Object.assign($('#under').style, { left: hook.offsetLeft + left - 10 + 'px', width: right - left + 20 + 'px', top: hook.offsetTop + top + last[0].offsetHeight * 0.98 + 'px' });
}
window.ready = Promise.all([document.fonts.ready, ...$$('img').map(i => i.decode().catch(() => {}))]).then(() => { placeUnder(); window.renderAt(0); return true; });
// the thumbnail: the cover, with the family already won over
window.thumb = () => {
  document.body.classList.add('thumb');
  window.renderAt(0);
  Object.assign(P.leaF.s, { lid: 1, lean: 0, head: -4, mouth: 2 });
  Object.assign(P.papaF.s, { mouth: 2, look: 5, head: 3, brow: -1 });
  tick(0, FILM(0));
};
if (location.hash.includes('thumb')) window.ready.then(window.thumb);
if (location.hash.includes('guides')) $('#guides').style.display = 'block';
if (location.hash.includes('play')) { const t0 = performance.now(); const loop = () => { window.renderAt(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); }; window.ready.then(loop); }
