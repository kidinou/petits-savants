# Petits Savants · vidéos TikTok (9:16)

An explainer for TikTok / Reels / Shorts: the fox presents the app, with the real screenshots on the TV
and a family using it. 1080 × 1920, 30 fps. The first frame is a cover that says it at once: school, on the TV.

- French: `out/petits-savants-tiktok.mp4` (48.3 s), ending on « Disponible sur Google Play, pour Android TV ! »
- English: `out/petits-savants-tiktok-en.mp4` (47 s). The app follows the French curriculum and is available
  in English; the TV shows the app's screens in English (`img-en/`, made by `capture-en.mjs`: the app run with its
  texts through `screens-en.json`), and the video ends on Google Play for Android TV.
- Other cuts of the French film, each with its own voice, hook and cover:
  - `out/petits-savants-tiktok-fr-ecrans.mp4` (42.4 s): "Votre enfant adore la télé ? Et si elle lui apprenait à
    lire ?", screen time that counts; no phone slate.
  - `out/petits-savants-tiktok-fr-ardoise.mp4` (33.1 s): "Et si votre enfant apprenait à écrire… avec la télé ?",
    the phone that becomes a slate; no lesson, exercises or gifts.
  - `out/petits-savants-tiktok-fr-appli.mp4` (43 s) and `out/petits-savants-tiktok-en-appli.mp4` (43.1 s): the
    download video. Hook "Votre télé devient une école" / "Your TV becomes a school", a rehook at 18 s
    ("Mais attendez… le meilleur arrive !": a WAIT sticker, a flash, a zoom and a whoosh, `rehook` in `VARIANTS`),
    then the phone slate, the parents' side, and a "Télécharger / Download on Google Play" end card.

- The story film, in 3D: `out/petits-savants-tiktok-story-fr.mp4` (45.8 s) and `out/petits-savants-tiktok-story-en.mp4`
  (50.4 s). A story TikTok: a kid tells how, in his blocky town, "school is inside the TV", the fox jumps out of the
  screen, the phone turns into a slate (the twist at 15–18 s), the fox goes through the roof, and switches the TV off
  himself when screen time is over; it ends on the Google Play download. Built with three.js in `story/`:
  `story/index.html` + `story/story.js` (the town, the living room, the family and the fox, built from boxes; 22 shots
  cut on the voice's words), `story/story_data.py` (captions of 1 to 3 words and the shot times → `story/data-<lang>.js`),
  `story/story_audio.py` (effects and music → `audio/mix-story-<lang>.wav`), `story/snap.mjs` (a contact sheet of one
  frame per shot). Voices: "Julien – voix acting dynamique" (French), "VALF – Child, Young, Playful" (English).
  Rebuild: `python3 story/story_data.py fr && python3 story/story_audio.py fr && node render.mjs story-fr`.
  Thumbnails: `out/thumb-story-fr.png` and `out/thumb-story-en.png`, a staged shot of the fox leaping out of the TV,
  made by `node story/thumbs.mjs` (or `node story/thumbs.mjs <lang> <seconds> <out.png>` for a frame of the film).
  Titles and descriptions are in `PUBLICATION.md`.
- The series, "The Fox's Secret Message": 10 episodes in 10 cities (Paris, Brussels, London, New York, Montreal,
  Tokyo, Sydney, Dubai, Dakar, Kinshasa), in French and English: `out/series/<nn>-<city>-<fr|en>.mp4`. The fox needs
  ten letters for a message to every kid; in each city a kid traces one letter on the phone slate, each episode
  recalls the letters found so far (shown on top) and ends on the next city; episode 10 reveals SUPERSTARS.
  `story/cities.py` holds the episodes and writes each voice script; `story/city.js` dresses each city (sky, houses,
  trees, traffic, landmark, living room, family); `story/series.html` + `story/series.js` are the story film's scenes
  made generic, with new shots (the secret, the dive into the TV, the letters in the sky, the party of the ten kids).
  Each voice was generated once with ElevenLabs (a different voice per episode and language) and aligned locally with
  faster-whisper (`story/align.py` → `audio/series/words-<id>.json`) when ElevenLabs gave no word times.
  Rebuild one episode: `python3 story/story_data.py 05-montreal-fr && python3 story/story_audio.py 05-montreal-fr &&
  node render.mjs 05-montreal-fr`; thumbnails: `node story/thumbs.mjs 01-paris-fr 01-paris-en …` →
  `out/series/thumb-<id>.png`; contact sheet: `node story/snap.mjs 05-montreal-fr /tmp/sheet.png`.
- Thumbnails: `out/thumb-<cut>.png` (1080 × 1920), to upload as each video's cover. Made by `node thumbs.mjs`
  (`index.html#thumb`): the opening cover, moved inside the 3:4 middle that TikTok shows in profile grids, with a
  Google Play badge.

- `index.html`, `js/` : the film, an HTML page drawn frame by frame (`window.renderAt(seconds)`).
  Open `index.html#play` (or `index.html?lang=en#play`) in a browser to watch it without sound;
  `#guides` shows the TikTok safe zones.
- `js/strings.js` : the on-screen text in English and in the other cuts (French is in `index.html`).
- `audio/voix.mp3`, `audio/voice-en.mp3` : the fox's voice, made with ElevenLabs (model `eleven_v4`;
  voices "Hugo – Punchy French Creator" and "Sheldon – Quirky, Clever, Enthusiastic").
  `audio/words-en.json` is the word alignment ElevenLabs returned for the English take.
- `build_data.py` : word timings of each voice and its loudness (captions, lip-sync) → `js/data-<lang>.js`.
- `make_audio.py` : sound effects and music (synthesised, no samples), mixed with the voice → `audio/mix*.wav`.
- `render.mjs` : screenshots every frame with Playwright, then encodes with ffmpeg.

Every animation cue in `js/main.js` is written in seconds of the French voice. Both voices are cut into the
same 35 captions, so `V()` moves each cue onto the voice in use (between matching captions and words).

The other cuts (`VARIANTS` in `build_data.py`) play the French film's timeline at another pace: each caption
names the French caption it stands for, and cuts skip parts of the film. `build_data.py` turns that into
`map` (voice seconds → film seconds) in `js/data-<cut>.js`; `main.js` shows the film time of each voice time,
and `make_audio.py` places each sound effect where the film shows it (or drops it, when its part was cut).

To rebuild:

```bash
npm install
for v in fr en fr-ecrans fr-ardoise fr-appli en-appli; do python3 build_data.py $v && python3 make_audio.py $v && node render.mjs $v; done
```

To change the text of a voice: generate a new voice file, then update its word timings and captions in
`build_data.py` (keep 35 captions, in the same order as the French ones). Cue times (`V(...)`) only need
changing when the French voice changes.
