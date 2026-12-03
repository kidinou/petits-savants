# Petits Savants · vidéo TikTok (9:16, 47 s)

An explainer for TikTok / Reels / Shorts: the fox presents the app, with the real screenshots on the TV
and a family using it. The result is `out/petits-savants-tiktok.mp4` (1080 × 1920, 30 fps).

- `index.html`, `js/` : the film, an HTML page drawn frame by frame (`window.renderAt(seconds)`).
  Open `index.html#play` in a browser to watch it without sound; `#guides` shows the TikTok safe zones.
- `audio/voix.mp3` : the fox's voice, made with ElevenLabs (voice "Hugo – Punchy French Creator", model `eleven_v4`).
- `build_data.py` : word timings of the voice and its loudness (captions, lip-sync) → `js/data.js`.
- `make_audio.py` : sound effects and music (synthesised, no samples), mixed with the voice → `audio/mix.wav`.
- `render.mjs` : screenshots every frame with Playwright, then encodes with ffmpeg.

To rebuild:

```bash
npm install
python3 build_data.py
python3 make_audio.py
node render.mjs
```

To change the text of the voice: generate a new `audio/voix.mp3`, then update the word timings
and captions at the top of `build_data.py` and the cue times (`V(...)`, in seconds of voice) in `js/main.js`.
