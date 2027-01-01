"""Exact word times from the times the voice service gave for each take.
usage: take_times.py <project> [tempo]   reads voice/cut.json and voice/times.json {take: [start of every spoken word, in s]}; rewrites the "t" and "end" of words.json."""
import json, sys, subprocess, os, wave
P = sys.argv[1]; T = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
C = json.load(open(P + "/voice/cut.json")); A = json.load(open(P + "/voice/times.json")); d = json.load(open(P + "/words.json")); W = d if isinstance(d, list) else d["words"]
# the cutter moves each cut by up to 60 ms, so the real lengths come from its own report
L = [l.split() for l in open(P + "/voice/report.txt") if " s  " in l]; i = 0; off = {}
for (n, a, b, gap, text), r in zip(C, L):
    pos = float(r[0]); ws = [t for t in A[n] if a - 0.02 <= t < b]; k = len(text.split()); assert len(ws) == k, (text, k, ws)
    for t in ws: W[i]["t"] = round(pos + (t - a) / T, 3); i += 1
assert i == len(W), (i, len(W))
for a, b in zip(W, W[1:] + [None]): a["end"] = round(min(a["t"] + 0.6, b["t"]) if b else a["t"] + 0.4, 3)
json.dump(d, open(P + "/words.json", "w"), indent=1); print(len(W), "words", " ".join(f"{i}:{w['w']}@{w['t']:.2f}" for i, w in enumerate(W)))
