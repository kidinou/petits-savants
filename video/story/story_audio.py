"""Sound effects and music for the story film (synthesised, no samples), mixed with the voice.
python3 story/story_audio.py <lang>  ->  audio/mix-story-<lang>.wav and audio/mix-story-<lang>-<no music>.wav
python3 story/story_audio.py <episode id>  ->  audio/series/mix-<id>.wav and mix-<id>-<no music>.wav"""
import json, math, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
AUD = HERE.parent / "audio"
SR = 44100
ID = sys.argv[1] if len(sys.argv) > 1 else "fr"            # fr / en (the story film) or an episode of the series (05-montreal-fr)
SERIES = "-" in ID
s = (HERE / f"data-{ID}.js").read_text()
DATA = json.loads(s[s.index("=") + 1:s.rindex(";")])
LANG = DATA["lang"]
OFF, DUR = DATA["off"], DATA["duration"]
SHOT = {sh[0]: sh[1] + OFF for sh in DATA["shots"]}
HIT = {sh[0]: (sh[2] + OFF if len(sh) > 2 and sh[2] is not None else SHOT[sh[0]] + .8) for sh in DATA["shots"]}
SHOT["town"] = 0.0
END = {sh[0]: (DATA["shots"][i + 1][1] + OFF if i + 1 < len(DATA["shots"]) else DUR) for i, sh in enumerate(DATA["shots"])}
WORDS = DATA["words"]
def word(shot, n):
    i = next(k for k, w in enumerate(WORDS) if w[1] + OFF >= SHOT[shot] - 0.01)
    return WORDS[min(len(WORDS) - 1, i + n)][1] + OFF
NO_MUSIC = "sans-musique" if LANG == "fr" else "no-music"
def letter_words(shot):       # the times of the single letters the voice reads in a shot (as in series.js)
    if shot not in SHOT: return []
    import re
    return [w[1] + OFF for w in WORDS if SHOT[shot] - .01 <= w[1] + OFF < END[shot] and re.fullmatch(r"[A-Z][,.!:;…]*", w[0].strip())]
rnd = np.random.default_rng(3)

def buf(): return np.zeros((int(DUR * SR) + SR, 2))
def tt(d): return np.arange(int(d * SR)) / SR
def fade(sig, a=0.003, r=0.01):
    n = len(sig); a, r = min(int(a * SR), n // 2), min(int(r * SR), n // 2)
    env = np.ones(n); env[:a] = np.linspace(0, 1, a); env[n - r:] = np.linspace(1, 0, r); return sig * env
def put(b, sig, t, gain=1.0, pan=0.0):
    if t < 0 or t >= DUR: return
    i = int(t * SR); sig = sig[: len(b) - i]
    b[i:i + len(sig), 0] += sig * gain * (1 - max(0, pan)); b[i:i + len(sig), 1] += sig * gain * (1 + min(0, pan))
def midi(n): return 440.0 * 2 ** ((n - 69) / 12)
def marimba(f, d=0.6, bright=0.35):
    t = tt(d); return fade((np.sin(2 * np.pi * f * t) + bright * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)) * np.exp(-t * 7))
def bell(f, d=1.2):
    t = tt(d); return fade((np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 4) + .25 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 9)) * np.exp(-t * 3.2))
def sweep(f0, f1, d, decay=18, vib=0.0):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    return fade(np.sin(ph + vib * np.sin(2 * np.pi * 7 * t)) * np.exp(-t * decay / max(d, .01) * .1))
def pop(): return sweep(300, 900, 0.09, 22)
def click(f=1700): t = tt(0.03); return fade(np.sin(2 * np.pi * f * t) * np.exp(-t * 160))
def noise(d, c0, c1, decay=4):
    t = tt(d); n = rnd.standard_normal(len(t)); out = np.zeros_like(n); y = 0.0
    cut = c0 * (c1 / c0) ** (t / d)
    for i in range(len(n)):
        a = 1 - math.exp(-2 * math.pi * cut[i] / SR); y += a * (n[i] - y); out[i] = y
    return fade(out * np.exp(-t * decay) * 3, 0.01, 0.05)
def whoosh(d=0.34): return noise(d, 400, 4200, 3) * np.sin(np.linspace(0, np.pi, int(d * SR)))
def arp(notes, step=0.07, d=0.7, voice=bell):
    out = np.zeros(int((step * len(notes) + d) * SR))
    for i, n in enumerate(notes):
        s = voice(midi(n), d) * 0.5; j = int(i * step * SR); out[j:j + len(s)] += s
    return out
def boom(d=0.9):
    t = tt(d); return fade(np.tanh(2 * np.sin(2 * np.pi * (60 * np.exp(-t * 3)) * t)) * np.exp(-t * 4) + noise(d, 900, 120, 5) * 0.8, 0.002, 0.1)

def make_sfx():
    b = buf()
    put(b, arp([72, 76, 79, 84], .06, .8), 0.05, .16)                                   # opening sparkle
    for n in ["classroom", "clock", "tvsOn", "lesson", "remote", "scan", "trace", "townSees", "evening", "smile", "want", "bye"]:
        put(b, whoosh(.26), SHOT[n] - .13, .10)                                         # a soft swish on the cuts
    # the clock: ticks, then the bell at eight
    eight = word("clock", 4)
    for k in range(int((eight - SHOT["clock"]) / .5) + 1): put(b, click(2400 if k % 2 else 1800), SHOT["clock"] + k * .5, .25)
    put(b, bell(midi(72), 1.6), eight, .3); put(b, bell(midi(67), 1.6), eight + .35, .26)
    # windows coming on, one after another
    for k in range(8): put(b, sweep(500 + k * 60, 1500 + k * 120, .08, 20), SHOT["tvsOn"] + .2 + k * .17, .1, (k / 7 - .5))
    # the fox jumps out of the screen
    fx = word("foxOut", 2)
    put(b, sweep(300, 2400, .7, 5), fx - .6, .16); put(b, arp([79, 84, 88, 91], .05, .6), fx - .1, .2); put(b, pop(), fx + .45, .35)
    put(b, pop(), word("foxHi", 6 if LANG == "fr" else 5), .35); put(b, arp([84, 88, 91], .05, .5), word("foxHi", 6 if LANG == "fr" else 5), .14)
    press = word("remote", 6 if LANG == "fr" else 5)
    put(b, click(1200), press, .5); put(b, marimba(midi(84), .5), press + .08, .25); put(b, marimba(midi(88), .6), press + .18, .25)
    # the rehook: a low drone, the phone buzzing, a shimmer that rises
    g = SHOT["glow"]; t = tt(SHOT["scan"] - g)
    drone = (np.sin(2 * np.pi * 55 * t) + .5 * np.sin(2 * np.pi * 82.5 * t) + .3 * np.sin(2 * np.pi * 110.3 * t)) * np.minimum(1, t / .4)
    put(b, fade(drone, .05, .2), g, .12)
    on = word("glow", 3)
    for k in range(3):
        tb = tt(.32); put(b, fade(np.sign(np.sin(2 * np.pi * 150 * tb)) * .3 * (1 + np.sin(2 * np.pi * 25 * tb)) / 2), on + k * .5, .14)
    put(b, sweep(400, 3200, SHOT["scan"] - on, 2, vib=.6), on, .08)
    put(b, whoosh(.5), SHOT["scan"] - .3, .2); put(b, boom(.5), SHOT["scan"], .25)
    done = word("scan", 4)
    put(b, sweep(1800, 1800, .09, 30), done, .2); put(b, sweep(2400, 2400, .12, 30), done + .12, .2)
    put(b, arp([72, 76, 79, 84, 88], .05, .7), SHOT["slate"] + .05, .22); put(b, whoosh(.4), SHOT["slate"], .18)
    # pencil on the slate, then a star
    tr = SHOT["trace"] + .15
    put(b, noise(1.3, 2500, 3500, .5) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * tt(1.3))), tr, .05)
    put(b, arp([84, 88, 91, 96], .05, .7), tr + 1.35, .2)
    # the jump, the roof, the town
    up = word("jump", 4)
    put(b, sweep(180, 1400, .45, 4), up - .05, .3)
    put(b, boom(1.1), SHOT["roof"] + .1, .5); put(b, noise(.8, 3000, 600, 3), SHOT["roof"] + .1, .25); put(b, whoosh(.8), SHOT["roof"] + .2, .25)
    for k in range(10): put(b, bell(midi(84 + (k * 5) % 12), .5), SHOT["townSees"] + .1 + k * .11, .05, (k % 3 - 1) * .5)
    put(b, pop(), SHOT["noAds"] + .05, .35); put(b, pop(), word("noAds", 2), .35)
    put(b, arp([67, 71, 74, 79], .08, 1.1), SHOT["smile"], .14)
    # the fox switches the TV off: click, the old-TV sound going down, silence
    off = word("off", 4)
    put(b, click(900), off, .5); put(b, sweep(1500, 60, .45, 3), off + .02, .3); put(b, noise(.25, 4000, 2000, 8), off, .08)
    put(b, arp([79, 76, 72], .1, .5, marimba), SHOT["bye"] + .2, .2)
    put(b, whoosh(.5), SHOT["cta"] - .25, .25); put(b, arp([72, 76, 79, 84, 88, 91], .06, 1.2), SHOT["cta"] + .05, .22)
    return b

def make_sfx_series():
    b = buf(); n = DATA["ep"]["n"]
    put(b, arp([72, 76, 79, 84], .06, .8), 0.05, .16)                                   # opening sparkle
    for k in SHOT:
        if k not in ("town", "foxOut", "slate", "roof", "jump", "cta"): put(b, whoosh(.26), SHOT[k] - .13, .10)
    for i, t in enumerate(letter_words("town")): put(b, pop(), t, .3); put(b, marimba(midi(72 + [0, 2, 4, 5, 7, 9, 11, 12, 14][i % 9]), .4), t + .02, .16)
    for k in range(8): put(b, sweep(500 + k * 60, 1500 + k * 120, .08, 20), SHOT["tvsOn"] + .2 + k * .17, .1, (k / 7 - .5))
    fx = HIT["foxOut"]
    put(b, sweep(300, 2400, .7, 5), fx - .6, .16); put(b, arp([79, 84, 88, 91], .05, .6), fx - .1, .2); put(b, pop(), fx + .45, .35)
    put(b, pop(), HIT["foxHi"], .35); put(b, arp([84, 88, 91], .05, .5), HIT["foxHi"], .14)
    press = HIT["remote"]
    put(b, click(1200), press, .5); put(b, marimba(midi(84), .5), press + .08, .25); put(b, marimba(midi(88), .6), press + .18, .25)
    if "secret" in SHOT:                                                                 # a mysterious hush, the ten question marks
        g = SHOT["secret"]; t = tt(SHOT["glow"] - g)
        put(b, fade((np.sin(2 * np.pi * 65.4 * t) + .4 * np.sin(2 * np.pi * 98 * t)) * np.minimum(1, t / .6), .05, .4), g, .09)
        at = next((w[1] + OFF for w in WORDS if w[1] + OFF >= g and w[0].lower().startswith(("lettres", "letters"))), g + 1.5)
        for k in range(10): put(b, bell(midi(79 + (k * 7) % 12), .6), at + k * .09, .07, (k / 9 - .5))
    g = SHOT["glow"]; t = tt(SHOT["scan"] - g)                                           # the phone: drone, buzz, shimmer
    put(b, fade((np.sin(2 * np.pi * 55 * t) + .5 * np.sin(2 * np.pi * 82.5 * t) + .3 * np.sin(2 * np.pi * 110.3 * t)) * np.minimum(1, t / .4), .05, .2), g, .12)
    on = HIT["glow"]
    for k in range(3):
        tb = tt(.32); put(b, fade(np.sign(np.sin(2 * np.pi * 150 * tb)) * .3 * (1 + np.sin(2 * np.pi * 25 * tb)) / 2), on + k * .5, .14)
    put(b, sweep(400, 3200, max(.3, SHOT["scan"] - on), 2, vib=.6), on, .08)
    put(b, whoosh(.5), SHOT["scan"] - .3, .2); put(b, boom(.5), SHOT["scan"], .25)
    done = HIT["scan"]
    put(b, sweep(1800, 1800, .09, 30), done, .2); put(b, sweep(2400, 2400, .12, 30), done + .12, .2)
    put(b, arp([72, 76, 79, 84, 88], .05, .7), SHOT["slate"] + .05, .22); put(b, whoosh(.4), SHOT["slate"], .18)
    tr = SHOT["trace"] + .15; dur = min(1.6, (END["trace"] - SHOT["trace"]) * .75)          # pencil, then the letter is won
    put(b, noise(dur, 2500, 3500, .5) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * tt(dur))), tr, .05)
    put(b, arp([84, 88, 91, 96, 100], .05, .8), tr + dur, .22); put(b, pop(), tr + dur, .3)
    up = HIT["jump"]
    put(b, sweep(180, 1400, .45, 4), up - .05, .3)
    put(b, boom(1.1), SHOT["roof"] + .1, .5); put(b, noise(.8, 3000, 600, 3), SHOT["roof"] + .1, .25); put(b, whoosh(.8), SHOT["roof"] + .2, .25)
    for k in range(10): put(b, bell(midi(84 + (k * 5) % 12), .5), SHOT["townSees"] + .1 + k * .11, .05, (k % 3 - 1) * .5)
    put(b, pop(), SHOT["noAds"] + .05, .35); put(b, pop(), HIT["noAds"], .35)
    put(b, arp([79, 76, 72], .1, .5, marimba), SHOT["bye"] + .2, .2)
    if "dive" in SHOT:                                                                   # into the TV, off to the next city
        dv = HIT["dive"]; put(b, sweep(300, 2600, .8, 3), dv - .3, .22); put(b, boom(.6), dv + .5, .3); put(b, arp([72, 79, 84, 91, 96], .05, .9), dv + .5, .2)
    if "reveal" in SHOT:
        for i, t in enumerate(letter_words("reveal")): put(b, bell(midi([72, 74, 76, 77, 79, 81, 83, 84, 86, 88][i % 10]), 1.0), t, .16, (i / 9 - .5))
        hit = HIT["party"]; put(b, boom(1.2), hit, .45); put(b, arp([72, 76, 79, 84, 88, 91, 96], .05, 1.4), hit, .26)
        cheer = noise(2.5, 1200, 2500, 1.2) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.3 * tt(2.5)))); put(b, cheer, hit + .05, .12)
    put(b, whoosh(.5), SHOT["cta"] - .25, .25); put(b, arp([72, 76, 79, 84, 88, 91], .06, 1.2), SHOT["cta"] + .05, .22)
    return b

def make_music():
    b = buf()
    BAR = 4 * 60 / 112; beat = BAR / 4
    CH = [(60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62)]       # C, Am, F, G
    LEAD = [[76, None, 79, None, 81, 79, 76, None], [72, None, 76, None, 77, 76, 72, None], [69, None, 72, 74, None, 72, 69, None], [71, None, 74, None, 79, None, 77, 74]]
    # the music plays except during the rehook (the drone takes over) and after the TV goes off
    if not SERIES: spans = [(0, SHOT["glow"] - .05), (SHOT["scan"], word("off", 4) + .05), (SHOT["cta"], DUR)]
    elif "reveal" in SHOT: spans = [(0, SHOT["glow"] - .05), (SHOT["scan"], SHOT["reveal"] - .05), (HIT["party"], DUR)]
    else: spans = [(0, SHOT.get("secret", SHOT["glow"]) - .05), (SHOT["scan"], HIT["dive"]), (SHOT["cta"], DUR)]
    for s0, s1 in spans:
        bar = 0
        while True:
            t0 = s0 + bar * BAR
            if t0 >= s1 - .05: break
            ch = CH[bar % 4]
            for e in range(8):
                te = t0 + e * beat / 2
                if te >= s1: break
                n = ch[(0, 2, 1, 2)[e % 4]] + (12 if e in (3, 7) else 0)
                put(b, marimba(midi(n + 12), .45), te, .09 if e % 2 else .12, -.25 if e % 2 else .25)
                if bar % 2 == 1 and LEAD[bar % 4][e]: put(b, bell(midi(LEAD[bar % 4][e]), .6), te, .035)
            for q in range(4):
                tq = t0 + q * beat
                if tq >= s1: break
                if q in (0, 2): put(b, sweep(120, 46, .16, 16), tq, .3)
                else: t = tt(.09); n = np.diff(np.concatenate([[0], rnd.standard_normal(len(t)) * np.exp(-t * 55)])); put(b, fade(n, .001, .01), tq, .09)
                t = tt(.4); put(b, fade(np.tanh(1.6 * np.sin(2 * np.pi * midi(ch[0] - 24) * t)) * np.exp(-t * 5), .004, .04), tq, .2 if q in (0, 2) else .12)
            bar += 1
    # a closing chord on the end card
    for n in (48, 60, 64, 67, 72, 76): put(b, marimba(midi(n), 1.8, .25), DUR - 1.9, .14)
    return b

def save(path, b):
    pcm = (np.clip(b[: int(DUR * SR)], -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

def lufs(path):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(log[log.rindex("I:") + 2:].split()[0])

def main():
    d, tag = (AUD / "series", ID) if SERIES else (AUD, f"story-{LANG}")
    sfx_wav, music_wav = d / f"sfx-{tag}.wav", d / f"music-{tag}.wav"
    save(sfx_wav, make_sfx_series() if SERIES else make_sfx()); save(music_wav, make_music())
    voice = d / f"voice-{tag}.mp3"
    vgain = lufs(AUD / "voix.mp3") - lufs(voice)
    for out, with_music in ((d / f"mix-{tag}.wav", True), (d / f"mix-{tag}-{NO_MUSIC}.wav", False)):
        ins = ["-i", str(voice), "-i", str(sfx_wav)] + (["-i", str(music_wav)] if with_music else [])
        f = f"[0:a]adelay={int(OFF * 1000)}:all=1,aresample={SR},pan=stereo|c0=c0|c1=c0,volume={vgain:.2f}dB[v];[1:a]volume=0.9[s];"
        if with_music:
            f += f"[2:a]volume='if(lt(t,{SHOT['cta']:.2f}),0.42,0.8)':eval=frame[m];[v][s][m]amix=inputs=3:normalize=0:duration=longest[x];"
        else:
            f += "[v][s]amix=inputs=2:normalize=0:duration=longest[x];"
        f += f"[x]apad=whole_dur={DUR},atrim=0:{DUR}[o]"
        pre = AUD / "_pre.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", f, "-map", "[o]", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_f32le", str(pre)], check=True)
        gain = -15.0 - lufs(pre)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(pre), "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled",
                        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(out)], check=True)
        pre.unlink(); print(out.name, f"gain {gain:+.1f} dB")

if __name__ == "__main__":
    main()
