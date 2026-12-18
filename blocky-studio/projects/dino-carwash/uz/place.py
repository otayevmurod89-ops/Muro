"""Fits the Uzbek narration onto the English video's timing: each sentence starts where the English one did
(the shots cut on those words), sped up a little where it is longer than its slot. Writes narration.wav,
words.json and captions.json (one Uzbek word at a time, same rules as the English captions)."""
import json, subprocess, sys, wave, os, re
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); P = os.path.dirname(HERE)
FF = sys.argv[1]; SR = 48000; END = 44.55
EN = json.load(open(os.path.join(P, "words.json")))["words"]
UZ = json.load(open(os.path.join(HERE, "words_raw.json")))
G = [(0, 8, 0), (8, 11, 8), (11, 16, 14), (16, 17, 21), (17, 22, 22), (22, 29, 26), (29, 35, 37), (35, 37, 44), (37, 40, 47), (40, 44, 51), (44, 49, 55),
     (49, 52, 61), (52, 55, 66), (55, 56, 71), (56, 57, 72), (57, 58, 73), (58, 66, 74), (66, 73, 84), (73, 79, 94), (79, 83, 103), (83, 87, 110), (87, 94, 114)]
assert sum(b - a for a, b, _ in G) == len(UZ) == 94
src = os.path.join(HERE, "narration_raw.wav")
subprocess.run([FF, "-loglevel", "error", "-y", "-i", os.path.join(HERE, "narration_raw.mp3"), "-ac", "1", "-ar", str(SR), src], check=True)
with wave.open(src) as w: raw = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
out = np.zeros(int(SR * (END + 0.1)), np.float32); words = []; prev_end = 0.0
for gi, (a, b, e) in enumerate(G):
    s0 = max(0.0, UZ[a][1] - 0.03); s1 = UZ[b - 1][2] + 0.06; d = s1 - s0
    start = max(EN[e]["t"], prev_end + 0.04)
    nxt = EN[G[gi + 1][2]]["t"] + 0.25 if gi + 1 < len(G) else END
    avail = max(0.3, nxt - start); tempo = min(1.45, max(1.0, d / avail))
    seg = raw[int(s0 * SR):int(s1 * SR)]
    if tempo > 1.001:
        tmp = os.path.join(HERE, "_seg.wav")
        with wave.open(tmp, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((seg * 32767).astype(np.int16).tobytes())
        r = subprocess.run([FF, "-loglevel", "error", "-i", tmp, "-af", f"atempo={tempo:.4f}", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
        seg = np.frombuffer(r.stdout, np.float32); os.remove(tmp)
    i0 = int(start * SR); seg = seg[:max(0, len(out) - i0)]
    fade = min(len(seg), int(0.01 * SR)); seg = seg.copy(); seg[-fade:] *= np.linspace(1, 0, fade)
    out[i0:i0 + len(seg)] += seg
    for w_, t0, t1 in UZ[a:b]: words.append({"w": w_, "t": round(start + (t0 - s0) / tempo, 3), "end": round(start + (t1 - s0) / tempo, 3)})
    prev_end = start + len(seg) / SR
    print(f"{gi:2d} en {EN[e]['t']:6.2f} start {start:6.2f} len {d:5.2f} tempo {tempo:4.2f} ends {prev_end:6.2f}  next {nxt:6.2f}")
out = out[:int(SR * END)]
with wave.open(os.path.join(HERE, "narration.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"speech_end": words[-1]["end"], "words": words}, open(os.path.join(HERE, "words.json"), "w"), indent=0, ensure_ascii=False)
def cap(s):
    bare = re.sub(r"[^\w'’-]", "", s).replace("’", "'")
    return bare.upper() if bare.lower() == "bum" else bare.lower()
caps = [{"w": cap(w["w"]), "f": round(w["t"] * 30)} for w in words]
json.dump(caps, open(os.path.join(HERE, "captions.json"), "w"), ensure_ascii=False)
print(len(words), "words; last ends", words[-1]["end"])
