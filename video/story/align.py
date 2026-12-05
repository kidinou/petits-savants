"""Word timings for a voice whose generation came back without them: transcribe it locally (faster-whisper),
then match the recognised words to the script, so each script word gets the time of its spoken match.
python3 story/align.py <episode id> ...   ->  audio/series/words-<id>.json (same format as ElevenLabs' words)"""
import difflib, json, re, subprocess, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from cities import script

AUD = Path(__file__).parent.parent / "audio" / "series"
_model = None
def model():
    global _model
    if _model is None:
        from faster_whisper import WhisperModel
        _model = WhisperModel("small", device="cpu", compute_type="int8")
    return _model

def norm(s): return re.sub(r"[^\w]", "", s.lower().replace("œ", "oe"))

def align(eid):
    n, lang = int(eid[:2]), eid[-2:]
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(AUD / f"voice-{eid}.mp3"), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    segs, _ = model().transcribe(audio, language=lang, word_timestamps=True, beam_size=5)
    heard = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    text = script(n, lang)[0].replace("/pəti savɑ̃/", "Petits Savants")
    toks = [t for t in re.split(r"\s+", text) if t]
    # script tokens (tags kept as zero-length words, like ElevenLabs' alignment)
    a = [norm(t) for t in toks]
    b = [norm(h[0]) for h in heard]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    times = [None] * len(toks)
    for i, j, size in sm.get_matching_blocks():
        for k in range(size): times[i + k] = (heard[j + k][1], heard[j + k][2])
    # fuzzy pass for the rest: closest unmatched heard word between the neighbours' times
    for i, t in enumerate(times):
        if t is not None or toks[i].startswith("["): continue
        prev = next((times[k][1] for k in range(i - 1, -1, -1) if times[k]), 0.0)
        nxt = next((times[k][0] for k in range(i + 1, len(times)) if times[k]), heard[-1][2])
        cands = [h for h in heard if h[1] >= prev - 0.05 and h[2] <= nxt + 0.05]
        best = max(cands, key=lambda h: difflib.SequenceMatcher(a=a[i], b=norm(h[0])).ratio(), default=None)
        times[i] = (best[1], best[2]) if best else (prev, prev)
    out, last = [], 0.0
    for tok, t in zip(toks, times):
        if t is None: t = (last, last)                       # an audio tag: no duration
        out.append({"text": tok.replace("Petits Savants", "Petits Savants"), "start": round(t[0], 3), "end": round(t[1], 3)}); last = t[1]
    # "Petits Savants" in the English script was one token pair already; keep monotonic times
    for k in range(1, len(out)):
        if out[k]["start"] < out[k - 1]["start"]: out[k]["start"] = out[k - 1]["start"]
        if out[k]["end"] < out[k]["start"]: out[k]["end"] = out[k]["start"]
    matched = sum(1 for i, j, s in sm.get_matching_blocks() for _ in range(s))
    (AUD / f"words-{eid}.json").write_text(json.dumps(out, ensure_ascii=False))
    print(eid, f"{matched}/{sum(1 for t in toks if not t.startswith('['))} words matched", flush=True)

if __name__ == "__main__":
    for e in sys.argv[1:]: align(e)
