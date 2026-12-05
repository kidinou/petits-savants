#!/usr/bin/env python3
"""Builds js/data-<lang>.js: the word timings of a voice-over and its loudness envelope (for the lip-sync).

    python3 build_data.py fr     (audio/voix.mp3, word timings below)
    python3 build_data.py en     (audio/voice-en.mp3, word timings from audio/words-en.json)

The word timings come from the ElevenLabs alignment of each voice. Both voices are cut into the same
35 captions, in the same order: main.js uses them to move every animation cue onto the other voice."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
VOICES = {"fr": HERE / "audio" / "voix.mp3", "en": HERE / "audio" / "voice-en.mp3"}

# [text, start, end] in seconds, relative to the start of the voice file.
WORDS_FR = [
 ["Psst,",0.142,0.4],["les",0.48,0.64],["parents !",0.8,1.0],
 ["Et",1.44,1.52],["si",1.6,1.68],["la",1.72,1.76],["télé",1.92,2.08],["du",2.16,2.24],["salon",2.32,2.64],
 ["devenait…",2.72,3.44],["une",3.6,3.84],["petite",3.92,4.16],["école ?",4.4,4.7],
 ["Moi,",5.107,5.36],["c'est",5.44,5.52],["le",5.6,5.68],["renard",5.76,6.08],["de",6.16,6.24],
 ["Petits",6.32,6.48],["Savants !",6.52,6.85],
 ["L'appli",7.093,7.44],["qui",7.52,7.6],["suit",7.68,7.84],["le",7.88,7.92],["programme",8.0,8.32],
 ["de",8.36,8.4],["l'école,",8.453,8.96],
 ["de",9.0,9.04],["la",9.12,9.2],["toute",9.253,9.36],["petite",9.44,9.6],["section",9.68,10.08],
 ["au",10.16,10.32],["CE2.",10.4,11.04],
 ["D'abord,",11.067,11.6],["une",11.72,11.84],["vraie",11.88,12.04],["leçon :",12.08,12.4],
 ["en",12.667,12.72],["images,",12.96,13.36],["et",13.44,13.52],["lue",13.573,13.68],["à",13.72,13.76],
 ["voix",13.8,13.92],["haute.",13.96,14.4],
 ["Ensuite,",14.48,15.04],["5",15.08,15.2],["exercices.",15.28,16.08],
 ["On",16.12,16.16],["répond",16.24,16.56],["avec",16.68,16.8],["la",16.84,16.88],["télécommande :",16.96,17.6],
 ["1,",17.84,18.16],["2,",18.2,18.56],["3",18.6,18.8],["ou",18.96,19.04],["4 !",19.08,19.4],
 ["Une",19.707,19.76],["erreur ?",19.92,20.2],["Presque !",20.4,20.95],
 ["On",21.173,21.2],["réessaie,",21.28,21.92],["sans",22.0,22.08],["pénalité.",22.12,22.8],
 ["Et",22.937,22.96],["pour",23.0,23.04],["écrire ?",23.12,23.5],
 ["On",23.733,23.76],["scanne",23.84,24.107],["le",24.133,24.16],["QR",24.24,24.48],["code,",24.56,24.88],
 ["et",24.96,25.04],["hop !",25.2,25.45],
 ["Le",25.573,25.6],["téléphone",25.76,26.16],["devient",26.24,26.48],["une",26.56,26.64],["ardoise.",26.76,27.36],
 ["Rien",27.44,27.6],["à",27.68,27.72],["installer.",27.76,28.32],
 ["À",28.4,28.48],["chaque",28.56,28.72],["bonne",28.8,28.92],["réponse,",28.96,29.44],
 ["je",29.52,29.6],["saute",29.76,30.0],["de",30.04,30.08],["joie !",30.16,30.45],
 ["Et",30.613,30.64],["avec",30.76,30.88],["ses",30.96,31.04],["étoiles,",31.12,31.6],
 ["votre",31.653,31.76],["enfant",31.84,32.08],["m'offre",32.16,32.48],["des",32.56,32.64],["cadeaux.",32.76,33.2],
 ["Côté",33.269,33.44],["parents :",33.6,33.85],
 ["un",34.027,34.08],["temps",34.16,34.24],["d'écran",34.293,34.56],["limité,",34.64,35.36],
 ["les",35.4,35.44],["progrès",35.52,35.92],["bien",35.96,36.08],["visibles,",36.16,36.8],
 ["zéro",36.88,37.04],["pub,",37.12,37.52],
 ["et",37.64,37.76],["aucune",37.88,38.16],["donnée",38.24,38.4],["collectée.",38.48,39.12],
 ["Petits",39.21,39.45], ["Savants :",39.53,40.13], ["151",40.17,40.33], ["leçons,",40.41,41.423], ["de",41.477,41.53],
 ["2",41.61,41.69], ["à",41.73,41.77], ["9",41.85,41.93], ["ans,",42.01,42.303], ["et",42.357,42.41],
 ["c'est",42.463,42.57], ["gratuit",42.65,43.05], ["pour",43.13,43.21], ["commencer.",43.25,43.85], ["Disponible",43.93,44.41],
 ["sur",44.49,44.65], ["Google",44.77,44.89], ["Play,",44.97,45.37], ["pour",45.45,45.53], ["Android",45.61,46.01],
 ["TV !",46.05,46.65],
]

# Caption groups: the text of each speech bubble, in order (must add up to WORDS).
CAPTIONS_FR = [
 "Psst, les parents !", "Et si la télé du salon", "devenait… une petite école ?",
 "Moi, c'est le renard", "de Petits Savants !", "L'appli qui suit le programme", "de l'école,",
 "de la toute petite section", "au CE2.",
 "D'abord, une vraie leçon :", "en images, et lue à voix haute.", "Ensuite, 5 exercices.",
 "On répond avec la télécommande :", "1, 2, 3 ou 4 !",
 "Une erreur ? Presque !", "On réessaie, sans pénalité.",
 "Et pour écrire ?", "On scanne le QR code,", "et hop !", "Le téléphone devient une ardoise.", "Rien à installer.",
 "À chaque bonne réponse,", "je saute de joie !", "Et avec ses étoiles,", "votre enfant m'offre des cadeaux.",
 "Côté parents :", "un temps d'écran limité,", "les progrès bien visibles,", "zéro pub,", "et aucune donnée collectée.",
 "Petits Savants :", "151 leçons,", "de 2 à 9 ans,", "et c'est gratuit pour commencer.", "Disponible sur Google Play, pour Android TV !",
]

CAPTIONS_EN = [
 "Psst, parents!", "What if your living-room TV", "became… a little school?",
 "Hi, I'm the fox", "from Petits Savants!", "The app that follows", "the French school curriculum,",
 "from nursery school", "to age 9.",
 "First, a real lesson:", "in pictures, and read aloud.", "Then, 5 exercises.",
 "You answer with the remote:", "1, 2, 3 or 4!",
 "A mistake? Almost!", "Try again, no penalty.",
 "And for handwriting?", "Scan the QR code,", "and voilà!", "The phone becomes a slate.", "Nothing to install.",
 "With every right answer,", "I jump for joy!", "And with their stars,", "your child buys me gifts.",
 "For parents:", "screen time limits,", "clear progress,", "zero ads,", "and no data collected.",
 "Petits Savants:", "151 lessons,", "for ages 2 to 9,", "and free to start.", "Now on Google Play, for Android TV!",
]

# Other cuts of the film: a new voice, laid over parts of the French film (the "master").
# Each caption names the master caption it stands for: its start and end land on that caption's, and
# its words on that caption's words when it has as many. A cut ends the film's segment at master time
# `out` and picks it up again at master time `in`, between the two captions it sits between.
FR_END = ["Petits Savants :", 30], ["151 leçons,", 31], ["de 2 à 9 ans,", 32], ["et c'est gratuit pour commencer.", 33], \
         ["Disponible sur Google Play, pour Android TV !", 34]
VARIANTS = {
    "fr-ecrans": {
        "captions": [
            ["Psst, les parents !", 0], ["Votre enfant adore la télé ?", 1], ["Et si elle lui apprenait à lire ?", 2],
            ["Avec Petits Savants,", 3], ["chaque minute d'écran compte !", 4],
            ["L'appli qui suit le programme", 5], ["de l'école,", 6], ["de la toute petite section", 7], ["au CE2.", 8],
            ["D'abord, une vraie leçon :", 9], ["en images, et lue à voix haute.", 10], ["Ensuite, 5 exercices.", 11],
            ["On répond avec la télécommande :", 12], ["1, 2, 3 ou 4 !", 13],
            ["Une erreur ? Presque !", 14], ["On réessaie, sans pénalité.", 15],
            ["À chaque bonne réponse,", 21], ["je saute de joie !", 22], ["Et avec ses étoiles,", 23], ["votre enfant m'offre des cadeaux.", 24],
            ["Et vous gardez la main :", 25], ["un temps d'écran limité,", 26], ["les progrès bien visibles,", 27], ["zéro pub,", 28],
            ["et aucune donnée collectée.", 29], *FR_END],
        "cuts": {16: (22.85, 28.38)},       # before caption 16: no slate on the phone
    },
    "fr-ardoise": {
        "captions": [
            ["Psst, les parents !", 0], ["Et si votre enfant", 1], ["apprenait à écrire… avec la télé ?", 2],
            ["Moi, c'est le renard", 3], ["de Petits Savants !", 4],
            ["L'appli qui suit le programme", 5], ["de l'école,", 6], ["de la toute petite section", 7], ["au CE2.", 8],
            ["Et pour écrire ?", 16], ["On scanne le QR code,", 17], ["et hop !", 18], ["Le téléphone devient une ardoise.", 19],
            ["Rien à installer.", 20], ["À chaque bonne réponse,", 21], ["je saute de joie !", 22],
            ["Côté parents :", 25], ["un temps d'écran limité,", 26], ["les progrès bien visibles,", 27], ["zéro pub,", 28],
            ["et aucune donnée collectée.", 29], *FR_END],
        "cuts": {9: (11.0, 23.18), 16: (30.55, 33.1)},   # no lesson and exercises, no gifts
    },
    # the download one: a hook in the first second, a rehook at about 18 s (where views drop), a call to download
    "fr-appli": {
        "captions": [
            ["Parents, regardez ça !", 0], ["Cette appli transforme la télé…", 1], ["en vraie petite école !", 2],
            ["C'est Petits Savants :", 4], ["le programme de l'école,", 5], ["de la toute petite section", 7], ["au CE2.", 8],
            ["D'abord, une vraie leçon :", 9], ["en images, et lue à voix haute.", 10], ["Puis, 5 exercices.", 11],
            ["On répond avec la télécommande :", 12], ["1, 2, 3 ou 4 !", 13],
            ["Mais attendez… le meilleur arrive !", 16],
            ["On scanne le QR code,", 17], ["et hop !", 18], ["Le téléphone devient une ardoise.", 19], ["Rien à installer.", 20],
            ["À chaque bonne réponse,", 21], ["je saute de joie !", 22],
            ["Et pour vous, les parents :", 25], ["un temps d'écran limité,", 26], ["les progrès bien visibles,", 27], ["zéro pub,", 28],
            ["et aucune donnée collectée.", 29],
            ["Alors, téléchargez Petits Savants !", 30], ["151 leçons,", 31], ["de 2 à 9 ans,", 32], ["et c'est gratuit pour commencer.", 33],
            ["Sur Google Play, pour Android TV !", 34]],
        "cuts": {12: (19.45, 23.18), 19: (30.55, 33.1)},  # no mistake and retry, no gifts
        "rehook": 12,
    },
    "en-appli": {
        "captions": [
            ["Parents, look at this!", 0], ["This app turns your TV…", 1], ["into a real little school!", 2],
            ["This is Petits Savants:", 4], ["it follows the French curriculum,", 5], ["from nursery school", 7], ["to age 9.", 8],
            ["First, a real lesson:", 9], ["in pictures, and read aloud.", 10], ["Then, 5 exercises.", 11],
            ["You answer with the remote:", 12], ["1, 2, 3 or 4!", 13],
            ["But wait… the best part is coming!", 16],
            ["Scan the QR code,", 17], ["and voilà!", 18], ["The phone becomes a slate.", 19], ["Nothing to install.", 20],
            ["With every right answer,", 21], ["I jump for joy!", 22],
            ["And for you, parents:", 25], ["screen time limits,", 26], ["clear progress,", 27], ["zero ads,", 28],
            ["and no data collected.", 29],
            ["So download Petits Savants!", 30], ["151 lessons,", 31], ["for ages 2 to 9,", 32], ["free to start.", 33],
            ["On Google Play, for Android TV!", 34]],
        "cuts": {12: (19.45, 23.18), 19: (30.55, 33.1)},
        "rehook": 12,
    },
}

def film_map(groups, master, captions, cuts):
    """Segments of [voice seconds, master seconds] points, one segment per stretch of film between cuts."""
    segs, cur = [], [(0.0, 0.0)]
    lo, hi = 0.0, float("inf")
    for k, (g, (_, m)) in enumerate(zip(groups, captions)):
        if k in cuts:
            out, inn = cuts[k]
            v = max(groups[k - 1][-1][2], g[0][1] - 0.15)
            segs.append((cur, lo, out)); cur, lo = [(v, inn)], inn
            cur_out = None
        src = master[m]
        pts = [(w[1], x[1]) for w, x in zip(g, src)] if len(g) == len(src) else [(g[0][1], src[0][1])]
        pts.append((g[-1][2], src[-1][2]))
        cur += pts
    segs.append((cur, lo, hi))
    result = []
    for i, (pts, lo, hi) in enumerate(segs):
        if i + 1 < len(segs):
            pts = pts + [(segs[i + 1][0][0][0], hi)]
        pts = sorted(p for p in pts if lo <= p[1] <= hi)
        clean = [pts[0]]
        for p in pts[1:]:
            if p[0] > clean[-1][0] and p[1] > clean[-1][1]:
                clean.append(p)
        result.append([[round(a, 3), round(b, 3)] for a, b in clean])
    return result

def master_to_voice(segs, m):
    """The voice time at which the film shows master time m, or None when m was cut."""
    for i, s in enumerate(segs):
        if i == 0 and m <= s[0][1]: return s[0][0] - (s[0][1] - m)
        if i == len(segs) - 1 and m >= s[-1][1]: return s[-1][0] + m - s[-1][1]
        for (a0, b0), (a1, b1) in zip(s, s[1:]):
            if b0 <= m <= b1: return a0 + (m - b0) * (a1 - a0) / (b1 - b0)
    return None

# What the voice was given in IPA, written back as it is spelled on screen.
RESPELL = {"/pəti": "Petits", "savɑ̃/": "Savants"}

def words_from_alignment(path, french=False):
    """ElevenLabs words → [text, start, end], without the audio tags, punctuation glued to its word."""
    out = []
    for w in json.loads(path.read_text()):
        t = w["text"].strip()
        if not t or (t.startswith("[") and t.endswith("]")):
            continue
        for k, v in RESPELL.items():
            t = t.replace(k, v)
        if all(not c.isalnum() for c in t) and out:
            out[-1][0] += (" " if french and t in "!?:;" else "") + t; out[-1][2] = w["end"]
        else:
            out.append([t, w["start"], w["end"]])
    return out

def caption_groups(WORDS, CAPTIONS):
    groups, i = [], 0
    for cap in CAPTIONS:
        j = i + 1
        while " ".join(w[0] for w in WORDS[i:j]) != cap:
            j += 1
            assert j <= len(WORDS), f"caption does not match the words: {cap!r}"
        groups.append(WORDS[i:j]); i = j
    assert i == len(WORDS), "words left without a caption"
    return groups

def envelope(VOICE, rate=60):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VOICE), "-ac", "1", "-ar", "24000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768
    hop = 24000 // rate
    n = len(x) // hop
    rms = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(axis=1))
    rms = rms / np.percentile(rms, 97)
    return [round(float(min(1.0, v)), 3) for v in rms], rate

def main():
    lang = sys.argv[1] if len(sys.argv) > 1 else "fr"
    VOICE = VOICES.get(lang, HERE / "audio" / f"voice-{lang}.mp3")
    extra = {}
    if lang == "fr":
        groups = caption_groups(WORDS_FR, CAPTIONS_FR)
    elif lang in VARIANTS:
        v = VARIANTS[lang]
        groups = caption_groups(words_from_alignment(HERE / "audio" / f"words-{lang}.json", french=lang.startswith("fr")), [c for c, _ in v["captions"]])
        extra["map"] = film_map(groups, caption_groups(WORDS_FR, CAPTIONS_FR), v["captions"], v["cuts"])
        if "rehook" in v:      # the caption that wins the viewer back: main.js and make_audio.py stage it
            g = groups[v["rehook"]]
            extra["rehook"] = [g[0][1], g[-1][2]]
    else:
        groups = caption_groups(words_from_alignment(HERE / "audio" / f"words-{lang}.json"), CAPTIONS_EN)
        assert len(groups) == len(CAPTIONS_FR), "every language needs the same captions as the French one"
    env, rate = envelope(VOICE)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(VOICE)],
                               capture_output=True, text=True, check=True).stdout)
    out = HERE / "js" / f"data-{lang}.js"
    out.write_text(f"// Generated by build_data.py — do not edit.\n(window.VOICES = window.VOICES || {{}})['{lang}'] = " + json.dumps(
        {"duration": round(dur, 3), "groups": groups, "envRate": rate, "env": env, **extra}, ensure_ascii=False) + ";\n")
    for g in groups:
        print(f"{g[0][1]:6.2f}  {' '.join(w[0] for w in g)}")
    print("voice", dur, "s;", len(env), "envelope samples")
    for s in extra.get("map", []):
        print("segment", s[0], "→", s[-1], f"({len(s)} points)")

if __name__ == "__main__":
    sys.exit(main())
