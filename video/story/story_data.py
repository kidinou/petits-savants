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

def spread(raw):
    """Words the aligner could not hear (laughs, whispers) come back with no length: share out the gap around them."""
    real = lambda w: not (w["text"].startswith("[") and w["text"].endswith("]")) and any(c.isalnum() for c in w["text"])
    i = 0
    while i < len(raw):
        if real(raw[i]) and raw[i]["end"] - raw[i]["start"] < 0.02:
            j = i
            while j < len(raw) and (not real(raw[j]) or raw[j]["end"] - raw[j]["start"] < 0.02): j += 1
            run = [k for k in range(i, j) if real(raw[k])]
            a = max([raw[k]["end"] for k in range(i) if real(raw[k]) and raw[k]["end"] - raw[k]["start"] >= 0.02] or [0.0]) + 0.15
            b = (raw[j]["start"] if j < len(raw) else a + 0.4 * len(run)) - 0.1
            if len(run) >= 2 and b - a > 0.2 * len(run):
                step = (b - a) / len(run)
                for q, k in enumerate(run): raw[k]["start"], raw[k]["end"] = a + q * step, a + (q + 0.85) * step
            i = j
        else: i += 1
    return raw

def words(lang, src=None):
    out = []
    raw = json.loads((src or AUD / f"words-story-{lang}.json").read_text())
    for w in (spread(raw) if src else raw):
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

def chunks(W, lang, key=None):
    """1 to 3 words per caption: a caption ends after punctuation, at 3 words or past 14 letters."""
    res, cur = [], []
    for i, w in enumerate(W):
        cur.append(w)
        text = " ".join(x[0] for x in cur)
        nxt = W[i + 1][0] if i + 1 < len(W) else ""
        if re.search(r"[,.!?…:]$", w[0]) or len(cur) == 3 or len(text) + len(nxt) + 1 > 15 or not nxt:
            res.append({"start": cur[0][1], "end": cur[-1][2],
                        "words": [[x[0], norm(x[0]).replace("'s", "") in (key or KEY[lang]) or norm(x[0]) in (key or KEY[lang])
                                  or (key is not None and re.fullmatch(r"[A-Z][,.!:;…]*", x[0]) is not None)] for x in cur]})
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

# ---------------------------------------------------------------- the series (story/cities.py)
EP_KEY = {
    "fr": "école télé renard secret message lettre lettres dix ville villes épisode leçon cinq exercices télécommande "
          "téléphone briller qr code ardoise toit zéro pub aucune donnée superstars dernier dernière google play android tv".split(),
    "en": "school tv fox secret message letter letters ten city cities episode lesson five exercises remote phone glow qr "
          "code slate roof zero ads no data superstars final last google play android tv!".split(),
}

def episode(eid):
    sys.path.insert(0, str(HERE)); import cities
    n, lang = int(eid[:2]), eid[-2:]
    e = cities.episode(n)
    text, plan = cities.script(n, lang)
    W = words(lang, AUD / "series" / f"words-{eid}.json")
    flat = [norm(w[0]) for w in W]
    same = lambda a, b: a == b or (len(b) > 2 and a.startswith(b)) or a.replace("'", "") == b.replace("'", "")
    shots, i = [], 0
    for name, anchor, hit in plan:
        if anchor is None: shots.append([name, 0.0, None]); continue
        p = anchor.split(); j = i
        while not all(j + q < len(flat) and same(flat[j + q], p[q]) for q in range(len(p))):
            j += 1
            assert j < len(flat), f"{eid}: phrase not found: {anchor} (after {flat[i:i+6]})"
        i = j; start = W[i][1]; h = None
        if hit:
            k = i
            while k < len(flat) and not same(flat[k], hit): k += 1
            assert k < len(flat), f"{eid}: hit not found: {hit}"
            h = W[k][1]
        shots.append([name, start, h]); i += len(p)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                str(AUD / "series" / f"voice-{eid}.mp3")], capture_output=True, text=True).stdout)
    city = e[2] if lang == "fr" else e[3]
    nxt = cities.EPISODES[n][2 if lang == "fr" else 3] if n < 10 else None
    key = EP_KEY[lang] + [norm(c) for ep in cities.EPISODES for c in ep[2:4]] +           [norm(e[4]), norm(e[4]).replace("grâce", "grace")]
    meta = {"n": n, "id": eid, "city": city, "cityId": e[1], "kid": e[4] if lang == "fr" else e[4].replace("Grâce", "Grace"),
            "girl": e[5], "letter": cities.WORD[n - 1], "word": cities.WORD, "next": nxt}
    data = {"lang": lang, "off": OFF, "voice": round(dur, 3), "duration": round(dur + OFF + 1.6, 2), "ep": meta,
            "shots": shots, "chunks": chunks(W, lang, key), "words": W}
    (HERE / f"data-{eid}.js").write_text("window.STORY = " + json.dumps(data, ensure_ascii=False) + ";\n")
    print(eid, " ".join(f"{s[0]}@{s[1] + OFF:.1f}" + (f"!{s[2] + OFF:.1f}" if s[2] else "") for s in shots), data["duration"], "s")

if __name__ == "__main__":
    a = sys.argv[1:] or ["fr"]
    for x in a: (main if x in ("fr", "en") else episode)(x)
