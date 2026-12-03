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
 ["Petits",39.257,39.36],["Savants :",39.44,39.75],
 ["151",40.0,40.85],["leçons,",40.88,41.2],
 ["de",41.32,41.44],["2",41.48,41.56],["à",41.6,41.68],["9",41.72,41.84],["ans,",41.92,42.16],
 ["et",42.2,42.24],["c'est",42.293,42.4],["gratuit",42.48,42.88],["pour",42.96,43.04],["commencer.",43.12,43.68],
 ["Bientôt",43.72,44.08],["sur",44.16,44.24],["Google",44.32,44.56],["Play !",44.64,44.95],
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
 "Petits Savants :", "151 leçons,", "de 2 à 9 ans,", "et c'est gratuit pour commencer.", "Bientôt sur Google Play !",
]

CAPTIONS_EN = [
 "Psst, parents!", "What if your living-room TV", "became… a little French school?",
 "Hi, I'm the fox", "from Petits Savants!", "The app that follows", "the French school curriculum,",
 "from nursery school", "to age 9.",
 "First, a real lesson:", "in pictures, and read aloud.", "Then, 5 exercises.",
 "You answer with the remote:", "1, 2, 3 or 4!",
 "A mistake? Presque!", "Almost! Try again, no penalty.",
 "And for handwriting?", "Scan the QR code,", "and voilà!", "The phone becomes a slate.", "Nothing to install.",
 "With every right answer,", "I jump for joy!", "And with their stars,", "your child buys me gifts.",
 "For parents:", "screen time limits,", "clear progress,", "zero ads,", "and no data collected.",
 "Petits Savants:", "151 lessons,", "all in French,", "and free to start.", "Now on Google Play, for Android TV!",
]

# What the voice was given in IPA, written back as it is spelled on screen.
RESPELL = {"/pəti": "Petits", "savɑ̃/": "Savants", "/pʁɛsk/": "Presque"}

def words_from_alignment(path):
    """ElevenLabs words → [text, start, end], without the audio tags, punctuation glued to its word."""
    out = []
    for w in json.loads(path.read_text()):
        t = w["text"].strip()
        if not t or (t.startswith("[") and t.endswith("]")):
            continue
        for k, v in RESPELL.items():
            t = t.replace(k, v)
        if all(not c.isalnum() for c in t) and out:
            out[-1][0] += t; out[-1][2] = w["end"]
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
    VOICE = VOICES[lang]
    if lang == "fr":
        groups = caption_groups(WORDS_FR, CAPTIONS_FR)
    else:
        groups = caption_groups(words_from_alignment(HERE / "audio" / f"words-{lang}.json"), CAPTIONS_EN)
    assert len(groups) == len(CAPTIONS_FR), "every language needs the same captions as the French one"
    env, rate = envelope(VOICE)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(VOICE)],
                               capture_output=True, text=True, check=True).stdout)
    out = HERE / "js" / f"data-{lang}.js"
    out.write_text(f"// Generated by build_data.py — do not edit.\n(window.VOICES = window.VOICES || {{}}).{lang} = " + json.dumps(
        {"duration": round(dur, 3), "groups": groups, "envRate": rate, "env": env}, ensure_ascii=False) + ";\n")
    for g in groups:
        print(f"{g[0][1]:6.2f}  {' '.join(w[0] for w in g)}")
    print("voice", dur, "s;", len(env), "envelope samples")

if __name__ == "__main__":
    sys.exit(main())
