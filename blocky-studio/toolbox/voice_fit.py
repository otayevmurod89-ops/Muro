"""Puts new takes into the time slots of a film whose pictures are already rendered.
usage: voice_fit.py <project folder>   voice/fit.json: rows [take, from, to, slot start, slot length]; writes audio/narration.wav (the old one is kept as audio/narration_old.wav)"""
import json, os, subprocess, sys, wave
import numpy as np
P = sys.argv[1]; R = 48000; FF = os.environ.get("FF", "ffmpeg"); O = P + "/audio/narration_old.wav"; N = P + "/audio/narration.wav"
if not os.path.exists(O): os.rename(N, O)
w = wave.open(O); T = w.getnframes() / w.getframerate(); y = np.zeros(int((T + 0.5) * R), np.float32); G = {}
def load(f, *a): return np.frombuffer(subprocess.run([FF, "-v", "error", *a[:4], "-i", f, "-af", ",".join(["highpass=f=70", *a[4:]]), "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
for n, a, b, t, d in json.load(open(P + "/voice/fit.json")):
    f = f"{P}/voice/{n}.mp3"
    if n not in G: x = load(f); e = np.sqrt(np.convolve(x * x, np.ones(2400) / 2400, "same")); G[n] = 0.1 / np.sqrt((x[e > e.max() * 0.1] ** 2).mean())
    k = min(1.3, max(0.94, (b - a) / d)); s = load(f, "-ss", str(a), "-t", str(b - a), f"atempo={k:.4f}") * G[n]; m = int(0.01 * R); s[:m] *= np.linspace(0, 1, m); s[-m:] *= np.linspace(1, 0, m); i = int(t * R); y[i:i + len(s)] += s[:len(y) - i]; print(f"{t:6.2f} {n:9s} tempo {k:.2f}  {len(s) / R:.2f} s in {d:.2f} s")
y /= max(1, np.abs(y).max() / 0.95); w = wave.open(N, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype("<i2").tobytes()); w.close()
