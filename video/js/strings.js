// On-screen text per language. French is what index.html holds; other languages replace the
// elements marked data-t="key". Pick the language with ?lang=en in the page address.
// The app's screens are swapped for their English captures where `shots` says so.

window.LANG = new URLSearchParams(location.search).get('lang') || 'fr';

const STRINGS = {
  en: {
    title: 'Petits Savants · TikTok video',
    kicker: 'Parents of kids aged 2 to 9',
    cover: 'School<br><span class="hl">on the TV</span> <span class="emo">📺</span>',
    stamp: 'Ages 2 to 9',
    hook: '<span>What</span> <span>if</span> <span>your</span><br><span>living&#8209;room</span> <span>TV</span><br>'
        + '<span>became…</span><br><span class="hl">a</span> <span class="hl">little</span> <span class="hl">school?</span>',
    prog: 'The French<br>curriculum',
    lesson: 'The lesson',
    lessonSub: 'In pictures, read aloud',
    exos: '5 exercises',
    noinstall: 'Nothing to install',
    f1: 'Screen time<br>limits', f2: 'Clear<br>progress', f3: 'Zero<br>ads', f4: 'No data<br>collected',
    etag: 'School at home, on the TV',
    ec1: '151 lessons', ec2: 'Ages 2 to 9', ec3: 'Free to start',
    toast: 'Almost!',
    cta: 'Get it on Google Play',
    android: 'For Android TV',
    slate: 'Trace the letter “L”',
    // the app's screens in English (img-en/, captured from the app with its texts in English)
    shots: 'img-en/',
    // layout tweaks for the longer English lines
    css: '#hook { top: 318px; font-size: 84px; } #ec3 { left: 540px !important; translate: -50% 0; }',
  },
  // other cuts of the French film (see VARIANTS in build_data.py)
  'fr-ecrans': {
    title: 'Petits Savants · vidéo TikTok · écrans',
    cover: 'La télé<br><span class="hl">qui fait l\'école</span> <span class="emo">📺</span>',
    hook: '<span>Votre</span> <span>enfant</span> <span>adore</span><br><span>la</span> <span>télé&nbsp;?</span><br>'
        + '<span>Et</span> <span>si</span> <span>elle</span> <span>lui</span><br>'
        + '<span class="hl">apprenait</span> <span class="hl">à</span> <span class="hl">lire&nbsp;?</span>',
    cta: 'Disponible sur Google Play', android: 'Pour Android TV',
    css: '#hook { top: 300px; font-size: 88px; } .floaty { translate: 0 56px; }',
  },
  'fr-appli': {
    title: 'Petits Savants · vidéo TikTok · téléchargez',
    cover: 'Votre télé devient<br><span class="hl">une école</span> <span class="emo">📺</span>',
    hook: '<span>Cette</span> <span>appli</span> <span>transforme</span><br><span>la</span> <span>télé</span><br>'
        + '<span>en</span> <span>vraie</span> <span class="hl">petite</span> <span class="hl">école&nbsp;!</span>',
    cta: 'Télécharger sur Google Play', android: 'Gratuit pour commencer · Android TV',
    rehook: 'ATTENDEZ…', rehookSub: 'le meilleur arrive !',
    css: '#hook { top: 330px; font-size: 100px; } #ecta { font-size: 48px; }',
  },
  'en-appli': {
    base: 'en',
    title: 'Petits Savants · TikTok video · download',
    cover: 'Your TV becomes<br><span class="hl">a school</span> <span class="emo">📺</span>',
    hook: '<span>This</span> <span>app</span> <span>turns</span><br><span>your</span> <span>TV</span> <span>into</span><br>'
        + '<span>a</span> <span>real</span> <span class="hl">little</span> <span class="hl">school!</span>',
    cta: 'Download on Google Play', android: 'Free to start · Android TV',
    rehook: 'WAIT…', rehookSub: 'the best part is coming!',
    css: '#hook { top: 330px; font-size: 98px; } #ec3 { left: 540px !important; translate: -50% 0; }',
  },
  'fr-ardoise': {
    title: 'Petits Savants · vidéo TikTok · ardoise',
    stamp: 'On y apprend à écrire <span class="emo">✏️</span>',
    hook: '<span>Et</span> <span>si</span> <span>votre</span> <span>enfant</span><br><span>apprenait</span> <span>à</span> <span>écrire…</span><br>'
        + '<span class="hl">avec</span> <span class="hl">la</span> <span class="hl">télé&nbsp;?</span>',
    cta: 'Disponible sur Google Play', android: 'Pour Android TV',
    css: '#hook { font-size: 98px; } #cstamp .emo { font-size: 40px; }',
  },
};

{
  // a cut can start from another language's texts and screens (base)
  const s = STRINGS[window.LANG] && { ...(STRINGS[STRINGS[window.LANG].base] || {}), ...STRINGS[window.LANG] };
  window.STR = s || {};
  if (s) {
    document.documentElement.lang = window.LANG.split('-')[0];
    document.title = s.title;
    if (s.css) document.head.insertAdjacentHTML('beforeend', `<style>${s.css}</style>`);
    if (s.shots) for (const img of document.querySelectorAll('img[src^="../img/"]:not([src$="icon.png"])')) img.src = s.shots + img.getAttribute('src').slice(7);
    for (const el of document.querySelectorAll('[data-t]')) {
      const k = el.dataset.t;
      if (k in s) el.innerHTML = s[k];
    }
  }
  document.body.dataset.lang = window.LANG;
}
