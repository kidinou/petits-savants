# Petits Savants · vidéo TikTok (9:16, 47 s)

An explainer for TikTok / Reels / Shorts: the fox presents the app, with the real screenshots on the TV
and a family using it. Two languages, 1080 × 1920, 30 fps:

- French: `out/petits-savants-tiktok.mp4` (47 s)
- English: `out/petits-savants-tiktok-en.mp4` (47.9 s). It says the app is in French and follows the French
  curriculum, as the English site does, and ends on Google Play for Android TV.

- `index.html`, `js/` : the film, an HTML page drawn frame by frame (`window.renderAt(seconds)`).
  Open `index.html#play` (or `index.html?lang=en#play`) in a browser to watch it without sound;
  `#guides` shows the TikTok safe zones.
- `js/strings.js` : the on-screen text in English (French is in `index.html`).
- `audio/voix.mp3`, `audio/voice-en.mp3` : the fox's voice, made with ElevenLabs (model `eleven_v4`;
  voices "Hugo – Punchy French Creator" and "Sheldon – Quirky, Clever, Enthusiastic").
  `audio/words-en.json` is the word alignment ElevenLabs returned for the English take.
- `build_data.py` : word timings of each voice and its loudness (captions, lip-sync) → `js/data-<lang>.js`.
- `make_audio.py` : sound effects and music (synthesised, no samples), mixed with the voice → `audio/mix*.wav`.
- `render.mjs` : screenshots every frame with Playwright, then encodes with ffmpeg.

Every animation cue in `js/main.js` is written in seconds of the French voice. Both voices are cut into the
same 35 captions, so `V()` moves each cue onto the voice in use (between matching captions and words).

To rebuild:

```bash
npm install
python3 build_data.py fr && python3 build_data.py en
python3 make_audio.py fr && python3 make_audio.py en
node render.mjs fr && node render.mjs en
```

To change the text of a voice: generate a new voice file, then update its word timings and captions in
`build_data.py` (keep 35 captions, in the same order as the French ones). Cue times (`V(...)`) only need
changing when the French voice changes.
