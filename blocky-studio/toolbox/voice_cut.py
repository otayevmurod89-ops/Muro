"""Cuts recorded takes of several speakers into one voice track.
usage: voice_cut.py <project folder> [tempo]   reads voice/cut.json: rows [take, from, to, gap after in s, text]; writes audio/narration.wav and script.txt.
Every take is brought to the same loudness, the cuts sit in silence and are faded, tempo (1.0 = as spoken) keeps the pitch."""
import json, subprocess, sys, os, wave
import numpy as np
P = sys.argv[1]; T = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0; R = 48000; FF = os.environ.get("FF", "ffmpeg")
def load(n):
    f = f"{P}/voice/{n}.mp3"; raw = subprocess.run([FF, "-v", "error", "-i", f, "-af", f"highpass=f=70,atempo={T}", "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout; x = np.frombuffer(raw, np.float32).copy()
    e = np.sqrt(np.convolve(x * x, np.ones(2400) / 2400, "same")); v = e > e.max() * 0.1; return x * (0.1 / np.sqrt((x[v] ** 2).mean())) # the same speech level for everybody
C = {}; out = []; words = []; pos = 0.0
for n, a, b, gap, text in json.load(open(P + "/voice/cut.json")):
    x = C.setdefault(n, None) if C.get(n) is not None else C.__setitem__(n, load(n)) or C[n]
    i, j = int(a / T * R), min(len(x), int(b / T * R)); e = np.abs(x); w = int(0.06 * R)
    def quiet(k): # the quietest place within 60 ms, so that no syllable is cut
        lo, hi = max(0, k - w), min(len(x) - 480, k + w); return lo + 240 * int(np.argmin([e[q:q + 480].mean() for q in range(lo, max(lo + 1, hi), 240)]))
    i, j = quiet(i) if i > 0 else 0, quiet(j) if j < len(x) - 960 else len(x); s = x[i:j].copy(); f = int(0.012 * R); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f); out += [s, np.zeros(int(gap * R), np.float32)]; words.append(text); print(f"{pos:6.2f}  {n:9s} {len(s) / R:5.2f} s  {text}"); pos += len(s) / R + gap
y = np.concatenate(out); y /= max(1, np.abs(y).max() / 0.95); os.makedirs(P + "/audio", exist_ok=True); w = wave.open(P + "/audio/narration.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype("<i2").tobytes()); w.close(); open(P + "/script.txt", "w").write(" ".join(words) + "\n"); print(f"{len(y) / R:.2f} s, {len(' '.join(words).split())} words")
