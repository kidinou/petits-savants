#!/usr/bin/env python3
"""Synthesises the sound effects and the music bed (numpy only), then mixes them with the voice.

    python3 make_audio.py [fr|en]

Writes audio/mix[-en].wav (voice + effects + music) and audio/mix-sans-musique.wav or audio/mix-en-no-music.wav
(voice + effects). Cue times follow js/main.js: written in seconds of the French voice, moved onto the other
voice the same way (see makeWarp in js/main.js)."""
import json, math, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
AUD = HERE / "audio"
SR = 44100
OFF = 0.35          # same as OFF in js/main.js
LANG = sys.argv[1] if len(sys.argv) > 1 else "fr"
VOICE_FILE = {"fr": "voix.mp3"}.get(LANG, f"voice-{LANG}.mp3")
SUFFIX = "" if LANG == "fr" else f"-{LANG}"
NO_MUSIC = "sans-musique" if LANG.split("-")[0] == "fr" else "no-music"

def load_data(lang):
    s = (HERE / "js" / f"data-{lang}.js").read_text()
    key = "] = "
    return json.loads(s[s.index(key) + len(key):s.rindex("}") + 1])
def load_groups(lang): return load_data(lang)["groups"]

def make_warp(src, dst):
    pts = [(0.0, 0.0)]
    for g, h in zip(src, dst):
        if len(g) == len(h):
            pts += [(w[1], x[1]) for w, x in zip(g, h)]
        else:
            pts.append((g[0][1], h[0][1]))
        pts.append((g[-1][2], h[-1][2]))
    pts.sort()
    P = [pts[0]]
    for p in pts[1:]:
        if p[0] > P[-1][0] and p[1] > P[-1][1]:
            P.append(p)
    def warp(t):
        if t >= P[-1][0]:
            return t - P[-1][0] + P[-1][1]
        i = 1
        while P[i][0] < t:
            i += 1
        (a0, b0), (a1, b1) = P[i - 1], P[i]
        return b0 + (t - a0) * (b1 - b0) / (a1 - a0)
    return warp

DATA = load_data(LANG)
if "map" in DATA:
    # another cut of the film: cues land where the film shows them; cues in a part that was cut are dropped
    from build_data import master_to_voice
    def V(t):
        v = master_to_voice(DATA["map"], t)
        return float("nan") if v is None else v + OFF
else:
    WARP = make_warp(load_groups("fr"), DATA["groups"])
    V = lambda t: WARP(t) + OFF
END = 47.9          # same as END in js/main.js
DUR = math.floor(V(END) * 10 + 0.5) / 10
rnd = np.random.default_rng(7)

def buf(): return np.zeros((int(DUR * SR) + SR, 2), dtype=np.float64)
def put(b, sig, t, gain=1.0, pan=0.0):
    if math.isnan(t): return
    i = int(t * SR)
    if i < 0: sig, i = sig[-i:], 0
    n = min(len(sig), len(b) - i)
    if n <= 0: return
    b[i:i + n, 0] += sig[:n] * gain * (1 - max(0, pan))
    b[i:i + n, 1] += sig[:n] * gain * (1 + min(0, pan))
def tt(d): return np.arange(int(d * SR)) / SR
def fade(sig, a=0.003, r=0.01):
    n = len(sig); e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na); e[n - nr:] = np.linspace(1, 0, nr); return sig * e
def midi(n): return 440.0 * 2 ** ((n - 69) / 12)

def marimba(f, d=0.6, bright=0.35):
    t = tt(d)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + bright * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 18) + 0.12 * np.sin(2 * np.pi * 10 * f * t) * np.exp(-t * 40)
    return fade(s, 0.002, 0.03)
def bell(f, d=1.2):
    t = tt(d)
    s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in ((1, 1, 4), (2.76, .45, 7), (5.4, .22, 11), (8.9, .1, 16)))
    return fade(s, 0.002, 0.05)
def sweep(f0, f1, d, decay=18, vib=0.0):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d) * (1 + vib * np.sin(2 * np.pi * 24 * t))
    return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * decay), 0.003, 0.02)
def pop(): return sweep(300, 900, 0.09, 22)
def click(f=1700):
    t = tt(0.04); return fade(np.sin(2 * np.pi * f * t) * np.exp(-t * 110) + 0.5 * rnd.standard_normal(len(t)) * np.exp(-t * 600), 0.0005, 0.005)
def noise_swept(d, c0, c1, c2):
    """White noise through a one-pole low-pass whose cutoff goes c0 → c1 → c2, minus a slow copy (band-pass-ish)."""
    n = int(d * SR); x = rnd.standard_normal(n); y = np.zeros(n); lo = np.zeros(n); a = b = 0.0
    u = np.arange(n) / n
    cut = np.where(u < 0.5, c0 + (c1 - c0) * u * 2, c1 + (c2 - c1) * (u - .5) * 2)
    k = 1 - np.exp(-2 * np.pi * cut / SR); kl = 1 - np.exp(-2 * np.pi * (cut * 0.25) / SR)
    for i in range(n):
        a += k[i] * (x[i] - a); b += kl[i] * (x[i] - b); y[i] = a - b
    return y * np.hanning(n) ** 1.2
def whoosh(d=0.34): return noise_swept(d, 500, 4200, 900)
def swish(d=0.18): return noise_swept(d, 1200, 5200, 2200)
def arp(notes, step=0.07, d=0.7, voice=bell):
    out = np.zeros(int((step * len(notes) + d) * SR))
    for i, n in enumerate(notes):
        s = voice(midi(n), d); j = int(i * step * SR); out[j:j + len(s)] += s
    return out

def make_sfx():
    b = buf()
    P = lambda t, g=.30, pan=0: put(b, pop(), t, g, pan)
    W = lambda t, g=.20: put(b, whoosh(), t - .12, g)
    Sw = lambda t, g=.12: put(b, swish(), t - .04, g)
    P(0.04, .34, -.3); W(0.1, .12)
    put(b, arp([88, 93, 96, 100], .08, .9), V(3.62), .10)                       # the school idea
    W(V(4.9), .26)
    put(b, sweep(330, 990, 0.2, 9), V(5.3), .14); put(b, sweep(90, 50, 0.2, 12), V(5.3), .2)   # TV on
    P(V(6.2)); P(V(7.95), .26, -.3)
    for i, t in enumerate([9.2, 9.38, 9.56, 9.74, 9.92, 10.12, 10.42]):          # the classes: a rising scale
        put(b, marimba(midi([72, 74, 76, 77, 79, 81, 84][i]), .5), V(t), .22, -.3)
    Sw(V(11.05)); P(V(11.1), .26, -.3)
    for i in range(4): put(b, click(1500 + i * 150), V(12.72 + i * .17), .16)
    put(b, bell(midi(88), .6), V(13.6), .07)
    Sw(V(14.46)); P(V(14.5), .26, -.3)
    for i in range(5): put(b, click(1200 + i * 120), V(15.12 + i * .13), .14, -.3)
    W(V(16.3), .2)
    for i, t in enumerate([17.84, 18.2, 18.6, 19.08]):                          # 1, 2, 3 or 4
        put(b, click(), V(t), .26, -.3); put(b, marimba(midi([72, 76, 79, 84][i]), .4), V(t) + .02, .16)
    put(b, click(), V(20.02), .26, -.3)
    put(b, marimba(midi(67), .5, .15), V(20.12), .2); put(b, marimba(midi(64), .6, .15), V(20.3), .2)     # "presque": gentle
    put(b, click(), V(21.56), .26, -.3)
    put(b, arp([84, 88, 91, 96], .07, .9), V(21.66), .13)                       # right answer
    W(V(22.95), .16); Sw(V(22.94)); W(V(23.36), .18); P(V(23.74))
    put(b, arp([91, 96, 100], .05, 1.1), V(25.2), .13); put(b, sweep(500, 1500, .16, 10), V(25.2), .08)   # hop !
    n = int(1.6 * SR); t = np.arange(n) / SR                                    # the finger on the slate
    scr = noise_swept(1.6, 1800, 2600, 1800) * (0.55 + 0.45 * np.sin(2 * np.pi * 9 * t) ** 2)
    put(b, scr, V(25.72), .10, -.3)
    P(V(27.44), .3, -.3); put(b, bell(midi(96), .7), V(27.5), .06)
    W(V(28.3), .14); Sw(V(28.38))
    put(b, arp([72, 76, 79, 84, 88, 91], .06, 1.2), V(28.44), .13)              # bravo
    put(b, noise_swept(.7, 3000, 7000, 5000), V(28.44), .07)
    put(b, sweep(220, 660, .3, 5, .02), V(29.74), .16, -.4); put(b, sweep(160, 90, .12, 20), V(30.28), .2, -.4)   # the jump
    put(b, sweep(260, 520, .18, 8, .02), V(30.3), .1, -.4)
    Sw(V(30.6))
    for i in range(6): put(b, bell(midi([96, 98, 100, 103, 105, 108][i]), .5), V(31.06) + i * .1 + .8, .07, -.4)
    P(V(32.74), .3, -.4); put(b, arp([93, 100, 105], .05, 1.0), V(32.8), .09)
    Sw(V(33.27)); W(V(33.5), .18)
    for i, t in enumerate([34.0, 35.38, 36.86, 37.66]):
        P(V(t), .3, .2 if i % 2 else -.2); put(b, marimba(midi([76, 79, 81, 84][i]), .5), V(t) + .03, .13)
    W(V(39.3), .26)
    if "rehook" in DATA:     # the rehook: a whoosh in, a stop, a little fanfare
        t = DATA["rehook"][0] + OFF
        put(b, whoosh(.3), t - .28, .3); put(b, sweep(900, 120, .22, 14), t, .22, -.2)
        put(b, arp([84, 88, 91, 96], .06, 1.0), t + .1, .12)
    P(V(39.28)); P(V(40.0), .28, -.2); P(V(41.3), .28, .2); P(V(42.5), .28)
    put(b, arp([72, 76, 79, 84, 88, 91, 96], .055, 1.6), V(43.95), .14)          # the call to action
    put(b, noise_swept(.8, 3000, 7000, 5000), V(43.99), .07)
    return b

def make_music():
    b = buf()
    BAR = (V(39.06) - V(4.76)) / 15      # about 105 bpm: the room starts on a bar, the end card too
    T0 = V(4.76) - 2 * BAR
    beat = BAR / 4
    CH = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]      # C, G, Am, F
    PAT = [0, 2, 1, 2, 0, 2, 1, 2]
    LEAD = [[76, None, 79, 81, None, 79, 76, None], [74, None, 79, None, 74, 71, None, None],
            [72, None, 76, 81, None, 76, 72, None], [72, 69, None, 72, 74, None, 77, None]]
    nbars = int((DUR - T0) / BAR) + 1
    for bar in range(nbars):
        t0 = T0 + bar * BAR
        if t0 > DUR - 0.6: break
        ch = CH[bar % 4]
        intro, calm, final = bar < 2, 13 <= bar < 15, bar >= 15
        last = t0 + BAR > DUR - 0.6
        if last:                                                    # closing chord
            for n in (48, 60, 64, 67, 72, 76):
                put(b, marimba(midi(n), 1.6, .25), t0, .16)
            put(b, bell(midi(84), 1.4), t0, .05)
            break
        for e in range(8):                                          # plucked arpeggio, in eighths
            te = t0 + e * beat / 2 + (0.012 if e % 2 else 0)
            n = ch[PAT[e]] + (12 if e in (3, 7) else 0)
            put(b, marimba(midi(n + 12), .5), te, (.085 if e % 2 else .11) * (.8 if intro else 1), -.25 if e % 2 else .25)
            if (final or (bar % 4 in (2, 3) and not intro and not calm)) and LEAD[bar % 4][e]:
                put(b, bell(midi(LEAD[bar % 4][e]), .7), te, .035 if not final else .05)
        if intro: continue
        for q, g in ((0, .26), (1.5, .16), (2, .22), (3.5, .12)):   # bass
            t = tt(.42); f = midi(ch[0] - 24)
            s = np.tanh(1.6 * np.sin(2 * np.pi * f * t)) * np.exp(-t * 5)
            put(b, fade(s, .004, .04), t0 + q * beat, g * (.7 if calm else 1))
        if calm: continue
        for q in (0, 2):                                            # soft kick
            put(b, sweep(120, 46, .16, 16), t0 + q * beat, .30)
        for q in (1, 3):                                            # snap on 2 and 4
            t = tt(.09); s = rnd.standard_normal(len(t)) * np.exp(-t * 55)
            s = np.diff(np.concatenate([[0], s]))                    # crude high-pass
            put(b, fade(s, .001, .01), t0 + q * beat, .09)
        for e in range(8):                                          # shaker
            t = tt(.05); s = np.diff(np.concatenate([[0], rnd.standard_normal(len(t)) * np.exp(-t * 90)]))
            put(b, s, t0 + e * beat / 2 + (0.012 if e % 2 else 0), .035 if e % 2 else .02, .4)
    # two pick-up notes before the first bar
    put(b, marimba(midi(79), .5), max(0, T0 - beat), .09); put(b, marimba(midi(76), .5), max(0, T0 - beat / 2), .09)
    return b

def save(path, b):
    b = b[: int(DUR * SR)]
    pcm = (np.clip(b, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

def main():
    sfx, music = make_sfx(), make_music()
    print("sfx peak %.2f  music peak %.2f" % (np.abs(sfx).max(), np.abs(music).max()))
    sfx_wav, music_wav = AUD / f"sfx{SUFFIX}.wav", AUD / f"music{SUFFIX}.wav"
    save(sfx_wav, sfx); save(music_wav, music)
    voice = ["-i", str(AUD / VOICE_FILE)]
    # every voice is brought to the loudness of the French one, so the music and effects sit the same under it
    def lufs(path):
        log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
        return float(log[log.rindex("I:") + 2:].split()[0])
    vgain = lufs(AUD / "voix.mp3") - lufs(AUD / VOICE_FILE)
    print(f"voice gain {vgain:+.1f} dB")
    # voice up front; the music sits well under it and comes up on the end card
    def mix(out, with_music):
        ins = voice + ["-i", str(sfx_wav)] + (["-i", str(music_wav)] if with_music else [])
        f = (f"[0:a]adelay={int(OFF * 1000)}:all=1,aresample={SR},pan=stereo|c0=c0|c1=c0,volume={vgain:.2f}dB[v];"
             f"[1:a]volume=0.9[s];")
        if with_music:
            f += (f"[2:a]volume='if(lt(t,{V(39.05):.2f}),0.34,if(lt(t,{V(46.6):.2f}),0.48,0.80))':eval=frame,aecho=0.8:0.5:60:0.18[m];"
                  "[v][s][m]amix=inputs=3:normalize=0:duration=longest[x];")
        else:
            f += "[v][s]amix=inputs=2:normalize=0:duration=longest[x];"
        f += f"[x]apad=whole_dur={DUR},atrim=0:{DUR}[o]"
        pre = AUD / "_pre.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", f, "-map", "[o]", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_f32le", str(pre)], check=True)
        # one static gain to reach -15 LUFS (no pumping), then a limiter for the few peaks
        log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(pre), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
        loud = float(log[log.rindex("I:") + 2:].split()[0])
        gain = -15.0 - loud
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(pre), "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled",
                        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(out)], check=True)
        pre.unlink()
        print(f"{out.name}: {loud:.1f} LUFS before, gain {gain:+.1f} dB")
    print(f"{LANG}: {DUR} s")
    mix(AUD / f"mix{SUFFIX}.wav", True); mix(AUD / f"mix{SUFFIX}-{NO_MUSIC}.wav", False)

if __name__ == "__main__":
    main()
