// The cast, drawn as SVG: the fox mascot, the family (front and back views) and the sofa.
// Every moving part is a <g> whose transform main.js writes each frame from a plain state object.

const K = {
  ink: '#1E2B45', orange: '#FF8A3D', orangeD: '#F0762A', earIn: '#B84E10', scarf: '#EF5B49', foot: '#613F2E',
  hat: '#8E5AF3', sun: '#FFC53D', blue: '#1C8FD6', green: '#22A447', cheek: '#FF7967',
};

function foxSVG(id) {
  return `
<svg id="${id}" class="fox" viewBox="0 0 400 500" overflow="visible">
  <defs><clipPath id="${id}-head"><circle cx="200" cy="180" r="118"/></clipPath></defs>
  <ellipse class="f-shadow" cx="200" cy="486" rx="130" ry="16" fill="#1E2B45" opacity=".16"/>
  <g class="f-all">
    <g class="f-tail">
      <path d="M262 418 Q372 410 356 300" fill="none" stroke="${K.orange}" stroke-width="58" stroke-linecap="round"/>
      <path d="M360 326 Q361 312 356 300" fill="none" stroke="#fff" stroke-width="58" stroke-linecap="round"/>
    </g>
    <ellipse cx="152" cy="480" rx="40" ry="18" fill="${K.foot}"/>
    <ellipse cx="248" cy="480" rx="40" ry="18" fill="${K.foot}"/>
    <ellipse cx="200" cy="388" rx="98" ry="96" fill="${K.orange}"/>
    <ellipse cx="200" cy="416" rx="58" ry="60" fill="#fff"/>
    <g class="f-armL"><path d="M122 338 L96 402" fill="none" stroke="${K.orangeD}" stroke-width="36" stroke-linecap="round"/></g>
    <g class="f-armR"><path d="M278 338 L304 402" fill="none" stroke="${K.orangeD}" stroke-width="36" stroke-linecap="round"/></g>
    <g class="f-head">
      <path d="M89 54 L92 164 L164 96 Z" fill="${K.orange}" stroke="${K.orange}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M109 84 L113 120 L137 98 Z" fill="${K.earIn}" stroke="${K.earIn}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M311 54 L308 164 L236 96 Z" fill="${K.orange}" stroke="${K.orange}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M291 84 L287 120 L263 98 Z" fill="${K.earIn}" stroke="${K.earIn}" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="200" cy="180" r="118" fill="#fff"/>
      <ellipse cx="200" cy="119" rx="148" ry="135" fill="${K.orange}" clip-path="url(#${id}-head)"/>
      <circle cx="129" cy="232" r="15" fill="${K.cheek}" opacity=".75"/>
      <circle cx="271" cy="232" r="15" fill="${K.cheek}" opacity=".75"/>
      <g class="f-eyes">
        <circle cx="159" cy="187" r="18.5" fill="${K.ink}"/><circle cx="165" cy="181" r="6" fill="#fff"/>
        <circle cx="241" cy="187" r="18.5" fill="${K.ink}"/><circle cx="247" cy="181" r="6" fill="#fff"/>
      </g>
      <ellipse cx="200" cy="243" rx="18" ry="13" fill="${K.ink}"/>
      <path class="f-smile" d="M181 266 Q200 284 219 266" fill="none" stroke="${K.ink}" stroke-width="7" stroke-linecap="round"/>
      <g class="f-mouth"><ellipse rx="17" ry="15" fill="#4A1626"/><ellipse cy="7" rx="10" ry="6" fill="${K.cheek}"/></g>
      <g class="f-hat">
        <path d="M150 92 L248 70 L186 -32 Z" fill="${K.hat}" stroke="${K.hat}" stroke-width="10" stroke-linejoin="round"/>
        <circle cx="186" cy="-36" r="13" fill="${K.sun}"/>
        <circle cx="184" cy="18" r="7" fill="${K.scarf}"/><circle cx="205" cy="48" r="7" fill="${K.green}"/>
        <circle cx="178" cy="62" r="7" fill="${K.sun}"/>
      </g>
    </g>
    <path d="M124 300 Q200 336 276 300 L270 276 Q200 308 130 276 Z" fill="${K.scarf}"/>
    <path d="M236 312 L262 356 L228 342 Z" fill="${K.scarf}" stroke="${K.scarf}" stroke-width="6" stroke-linejoin="round"/>
  </g>
</svg>`;
}

// People. `kind` is 'adult' or 'kid'; `hair` is 'short', 'long' or 'puffs'.
const BUILD = {
  adult: { TH: 230, TW: 96, HR: 68, HY: -305, UL: 92, FL: 84, legW: 70, legH: 215, legGap: 14 },
  kid:   { TH: 165, TW: 76, HR: 70, HY: -232, UL: 68, FL: 62, legW: 54, legH: 105, legGap: 10 },
};

function hairFront(style, R, HY, col) {
  const cap = `M${-R - 3} ${HY + 4} A${R + 3} ${R + 3} 0 0 1 ${R + 3} ${HY + 4} Q${R - 8} ${HY - 34} 0 ${HY - 38} Q${-R + 8} ${HY - 34} ${-R - 3} ${HY + 4} Z`;
  if (style === 'long') {
    return `<path d="M${-R - 3} ${HY + 8} A${R + 3} ${R + 3} 0 0 1 ${R + 3} ${HY + 8} Q${R - 2} ${HY - 28} ${R - 44} ${HY - 46} Q${-14} ${HY - 18} ${-R - 3} ${HY + 8} Z" fill="${col}"/>`;
  }
  if (style === 'puffs') {
    return `<path d="${cap}" fill="${col}"/><circle cx="${-R + 6}" cy="${HY - R + 16}" r="9" fill="${K.sun}"/><circle cx="${R - 6}" cy="${HY - R + 16}" r="9" fill="${K.sun}"/>`;
  }
  return `<path d="${cap}" fill="${col}"/>`;
}
function hairBehind(style, R, HY, col) {
  if (style === 'long') {
    return `<path d="M${-R - 14} ${HY} A${R + 14} ${R + 18} 0 0 1 ${R + 14} ${HY} L${R + 22} ${HY + 112} Q${R} ${HY + 132} ${R - 34} ${HY + 116} L${-R + 34} ${HY + 116} Q${-R} ${HY + 132} ${-R - 22} ${HY + 112} Z" fill="${col}"/>`;
  }
  if (style === 'puffs') {
    return `<circle cx="${-R - 2}" cy="${HY - R + 2}" r="42" fill="${col}"/><circle cx="${R + 2}" cy="${HY - R + 2}" r="42" fill="${col}"/>`;
  }
  return '';
}
function arm(side, b, c, cls) {
  const sx = side * (b.TW - 12), sy = -b.TH + 30;
  return `<g transform="translate(${sx} ${sy})"><g class="${cls}-arm${side < 0 ? 'L' : 'R'}">
    <path d="M0 0 L0 ${b.UL}" stroke="${c.shirtD}" stroke-width="${b.TW * 0.46}" stroke-linecap="round" fill="none"/>
    <g transform="translate(0 ${b.UL})"><g class="${cls}-fore${side < 0 ? 'L' : 'R'}">
      <path d="M0 0 L0 ${b.FL}" stroke="${c.skin}" stroke-width="${b.TW * 0.36}" stroke-linecap="round" fill="none"/>
      <circle cx="0" cy="${b.FL + 6}" r="${b.TW * 0.23}" fill="${c.skin}"/>
    </g></g>
  </g></g>`;
}

// Front view, sitting or standing. The origin is the middle of the hips.
function personFront(id, kind, c) {
  const b = BUILD[kind], R = b.HR, HY = b.HY;
  const leg = (s) => {
    const x = s < 0 ? -b.legGap - b.legW : b.legGap;
    return `<rect x="${x}" y="-28" width="${b.legW}" height="${b.legH + 28}" rx="${b.legW / 2}" fill="${c.pants}"/>
      <rect x="${x - 7}" y="${b.legH - 16}" width="${b.legW + 14}" height="40" rx="18" fill="${c.shoes}"/>`;
  };
  return `<g id="${id}" class="person"><g class="p-move">
    <g class="p-legs">${leg(-1)}${leg(1)}</g>
    <g class="p-upper">
      ${hairBehind(c.hair, R, HY, c.hairCol)}
      <rect x="${-b.TW}" y="${-b.TH}" width="${b.TW * 2}" height="${b.TH + 12}" rx="${b.TW * 0.5}" fill="${c.shirt}"/>
      ${c.motif ? `<text x="0" y="${-b.TH * 0.42}" font-size="${b.TW * 0.8}" text-anchor="middle">${c.motif}</text>` : ''}
      ${arm(-1, b, c, 'p')}${arm(1, b, c, 'p')}
      <rect x="-20" y="${HY + R - 14}" width="40" height="42" fill="${c.skinD}"/>
      <g class="p-head">
        <circle cx="${-R + 2}" cy="${HY + 6}" r="14" fill="${c.skin}"/><circle cx="${R - 2}" cy="${HY + 6}" r="14" fill="${c.skin}"/>
        <circle cx="0" cy="${HY}" r="${R}" fill="${c.skin}"/>
        ${hairFront(c.hair, R, HY, c.hairCol)}
        <g class="p-brows" stroke="${c.hairCol}" stroke-width="5" stroke-linecap="round" fill="none">
          <path d="M-35 ${HY - 12} q11 -7 22 -1"/><path d="M13 ${HY - 13} q11 -6 22 1"/>
        </g>
        <g class="p-eyes"><circle cx="-24" cy="${HY + 6}" r="8" fill="${K.ink}"/><circle cx="24" cy="${HY + 6}" r="8" fill="${K.ink}"/>
          <circle cx="-21.5" cy="${HY + 3.5}" r="2.6" fill="#fff"/><circle cx="26.5" cy="${HY + 3.5}" r="2.6" fill="#fff"/></g>
        <circle cx="-42" cy="${HY + 26}" r="12" fill="${K.cheek}" opacity=".45"/><circle cx="42" cy="${HY + 26}" r="12" fill="${K.cheek}" opacity=".45"/>
        <path class="p-m0" d="M-16 ${HY + 30} q16 15 32 0" fill="none" stroke="${K.ink}" stroke-width="5.5" stroke-linecap="round"/>
        <path class="p-m1" d="M-12 ${HY + 36} h24" fill="none" stroke="${K.ink}" stroke-width="5.5" stroke-linecap="round"/>
        <path class="p-m2" d="M-19 ${HY + 27} q19 30 38 0 z" fill="#7A2231" stroke="#7A2231" stroke-width="5" stroke-linejoin="round"/>
      </g>
    </g>
  </g></g>`;
}

// Back view (watching the TV). The origin is the middle of the shoulders.
function personBack(id, kind, c) {
  const b = BUILD[kind], R = b.HR, cy = -R - 10;
  const bArm = (side) => {
    const sx = side * (b.TW - 10);
    return `<g transform="translate(${sx} 28)"><g class="p-arm${side < 0 ? 'L' : 'R'}">
      <path d="M0 0 L0 ${b.UL}" stroke="${c.shirtD}" stroke-width="${b.TW * 0.46}" stroke-linecap="round" fill="none"/>
      <g transform="translate(0 ${b.UL})"><g class="p-fore${side < 0 ? 'L' : 'R'}">
        <path d="M0 0 L0 ${b.FL}" stroke="${c.skin}" stroke-width="${b.TW * 0.36}" stroke-linecap="round" fill="none"/>
        <circle cx="0" cy="${b.FL + 6}" r="${b.TW * 0.23}" fill="${c.skin}"/>
      </g></g>
    </g></g>`;
  };
  let hair = `<path d="M${-R - 3} ${cy + 26} A${R + 3} ${R + 3} 0 1 1 ${R + 3} ${cy + 26} Q0 ${cy + 62} ${-R - 3} ${cy + 26} Z" fill="${c.hairCol}"/>`;
  if (c.hair === 'long') hair = `<path d="M${-R - 12} ${cy} A${R + 12} ${R + 14} 0 0 1 ${R + 12} ${cy} L${R + 18} 62 Q0 92 ${-R - 18} 62 Z" fill="${c.hairCol}"/>`;
  if (c.hair === 'puffs') hair = `<circle cx="${-R - 2}" cy="${cy - R + 12}" r="42" fill="${c.hairCol}"/><circle cx="${R + 2}" cy="${cy - R + 12}" r="42" fill="${c.hairCol}"/>${hair}
    <circle cx="${-R + 6}" cy="${cy - R + 26}" r="9" fill="${K.sun}"/><circle cx="${R - 6}" cy="${cy - R + 26}" r="9" fill="${K.sun}"/>`;
  return `<g id="${id}" class="person"><g class="p-move"><g class="p-upper">
    ${bArm(-1)}${bArm(1)}
    <rect x="${-b.TW}" y="0" width="${b.TW * 2}" height="340" rx="${b.TW * 0.5}" fill="${c.shirt}"/>
    <rect x="-20" y="-24" width="40" height="40" fill="${c.skinD}"/>
    <g class="p-head">
      <circle cx="${-R + 1}" cy="${cy + 8}" r="13" fill="${c.skin}"/><circle cx="${R - 1}" cy="${cy + 8}" r="13" fill="${c.skin}"/>
      <circle cx="0" cy="${cy}" r="${R}" fill="${c.skin}"/>
      ${hair}
    </g>
  </g></g></g>`;
}

const SOFA = { back: '#4F5FD6', cushion: '#5D6EE6', seat: '#6C7DF2', arm: '#4353C4', base: '#3A48AD' };

// Front view of the sofa. The origin is the middle of the seat line (where the hips sit).
function sofaFront() {
  return `<g class="sofa">
    <rect x="-436" y="-335" width="872" height="400" rx="72" fill="${SOFA.back}"/>
    <rect x="-404" y="-305" width="262" height="300" rx="52" fill="${SOFA.cushion}"/>
    <rect x="-131" y="-305" width="262" height="300" rx="52" fill="${SOFA.cushion}"/>
    <rect x="142" y="-305" width="262" height="300" rx="52" fill="${SOFA.cushion}"/>
    <rect x="-80" y="150" width="34" height="34" rx="8" fill="#8A5A2B"/><rect x="46" y="150" width="34" height="34" rx="8" fill="#8A5A2B"/>
    <rect x="-430" y="70" width="860" height="90" rx="24" fill="${SOFA.base}"/>
    <rect x="-424" y="-34" width="848" height="124" rx="48" fill="${SOFA.seat}"/>
    <rect x="-516" y="-196" width="124" height="356" rx="58" fill="${SOFA.arm}"/>
    <rect x="392" y="-196" width="124" height="356" rx="58" fill="${SOFA.arm}"/>
  </g>`;
}

const CAST = {
  papa:  { skin: '#8D5A3B', skinD: '#7A4B30', hair: 'short', hairCol: '#1F1A1A', shirt: '#22A447', shirtD: '#1C9140', pants: '#2F3E63', shoes: '#F4F6FA' },
  maman: { skin: '#E8B48A', skinD: '#D69F76', hair: 'long',  hairCol: '#5A2E1C', shirt: '#E04A37', shirtD: '#C93E2D', pants: '#2F3E63', shoes: '#F4F6FA' },
  lea:   { skin: '#B97A52', skinD: '#A56B46', hair: 'puffs', hairCol: '#2A1B16', shirt: '#FFC53D', shirtD: '#F0B429', pants: '#8A57E8', shoes: '#EF5B49', motif: '⭐' },
};
