"""Word timings of the story voice -> story/data-<lang>.js: short captions (1 to 3 words, the way story
TikToks show them), the time each shot starts, and the voice's words (the fox's mouth uses them)."""
import json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).parent
AUD = HERE.parent / "audio"
OFF = 0.15                     # the voice starts this long after the first frame (same as OFF in story.js)

# Each shot starts on the first word of its phrase, searched after the previous shot's.
SHOTS = {
    "fr": [("town", "dans cette ville"), ("classroom", "l'école est"), ("clock", "chaque matin"), ("tvsOn", "toutes les télés"),
           ("foxOut", "et un renard"), ("foxHi", "c'est le renard"), ("lesson", "il nous fait"), ("remote", "puis cinq"),
           ("glow", "mais un jour"), ("scan", "j'ai scanné"), ("slate", "et mon téléphone"), ("trace", "j'ai tracé"),
           ("jump", "et le renard a sauté"), ("roof", "qu'il a traversé"), ("townSees", "toute la ville"),
           ("evening", "le soir"), ("noAds", "zéro pub"), ("smile", "ils ont souri"), ("want", "alors j'ai"),
           ("off", "mais le renard"), ("bye", "temps d'écran"), ("cta", "petits savants")],
    "en": [("town", "in this town"), ("classroom", "school is"), ("clock", "every morning"), ("tvsOn", "every tv"),
           ("foxOut", "and a fox"), ("foxHi", "that's the"), ("lesson", "he gives"), ("remote", "then five"),
           ("glow", "but one day"), ("scan", "i scanned"), ("slate", "and my phone"), ("trace", "i traced"),
           ("jump", "and the fox jumped"), ("roof", "he went through"), ("townSees", "the whole town"),
           ("evening", "that night"), ("noAds", "zero ads"), ("smile", "they smiled"), ("want", "so i wanted"),
           ("off", "but the fox"), ("bye", "screen time's"), ("cta", "petits savants")],
}
# Words shown in yellow capitals.
KEY = {
    "fr": "école télé télés renard petits savants maître leçon cinq exercices télécommande mais jour briller qr code ardoise "
          "lettre toit ville progrès zéro pub donnée souri éteint terminé demain google play android tv".split(),
    "en": "school tv fox petits savants teacher lesson five exercises remote but day glow qr code slate letter roof town "
          "progress zero ads data smiled off over tomorrow google play android tv!".split(),
}
RESPELL = {"/pəti": "Petits", "savɑ̃/": "Savants"}

def norm(s): return re.sub(r"[^\w'’ ]", "", s.lower().replace("’", "'")).strip()

def words(lang):
    out = []
    for w in json.loads((AUD / f"words-story-{lang}.json").read_text()):
        t = w["text"].strip()
        if not t or (t.startswith("[") and t.endswith("]")): continue
        for k, v in RESPELL.items(): t = t.replace(k, v)
        t = t.replace("«", "").replace("»", "").replace('"', "").strip()
        if not t: continue
        if not any(c.isalnum() for c in t) and out:
            out[-1][0] += (" " if lang == "fr" and t in "!?:;" else "") + t; out[-1][2] = w["end"]
        else:
            out.append([t, w["start"], w["end"]])
    return out

def chunks(W, lang):
    """1 to 3 words per caption: a caption ends after punctuation, at 3 words or past 14 letters."""
    res, cur = [], []
    for i, w in enumerate(W):
        cur.append(w)
        text = " ".join(x[0] for x in cur)
        nxt = W[i + 1][0] if i + 1 < len(W) else ""
        if re.search(r"[,.!?…:]$", w[0]) or len(cur) == 3 or len(text) + len(nxt) + 1 > 15 or not nxt:
            res.append({"start": cur[0][1], "end": cur[-1][2],
                        "words": [[x[0], norm(x[0]).replace("'s", "") in KEY[lang] or norm(x[0]) in KEY[lang]] for x in cur]})
            cur = []
    return res

def main(lang):
    W = words(lang)
    flat = [norm(w[0]) for w in W]
    shots, i = [], 0
    for name, phrase in SHOTS[lang]:
        p = phrase.split()
        while flat[i:i + len(p)] != p:
            i += 1
            assert i < len(flat), f"phrase not found: {phrase}"
        shots.append([name, W[i][1]])
        i += len(p)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                str(AUD / f"voice-story-{lang}.mp3")], capture_output=True, text=True).stdout)
    data = {"lang": lang, "off": OFF, "voice": round(dur, 3), "duration": round(dur + OFF + 1.6, 2),
            "shots": shots, "chunks": chunks(W, lang), "words": W}
    (HERE / f"data-{lang}.js").write_text("window.STORY = " + json.dumps(data, ensure_ascii=False) + ";\n")
    for s in shots: print(f"{s[1] + OFF:6.2f}  {s[0]}")
    print(len(data["chunks"]), "captions;", data["duration"], "s")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "fr")
