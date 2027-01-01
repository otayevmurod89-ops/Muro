"""words.json + narration.wav -> .lab/data.json for the film page (captions, mouth energy per frame).
usage: python scripts/cinema_data.py projects/<name> <narration.wav> <words.json> [hold frames]"""
import sys, json, re, subprocess, numpy as np, imageio_ffmpeg
proj, wav, wj = sys.argv[1:4]; hold = int(sys.argv[4]) if len(sys.argv) > 4 else 8; F = int(__import__('os').environ.get('FPS', 24)) # 24 pictures a second, as in the cinema
d = json.load(open(wj)); W = d["words"]; names = {"dracula": "Dracula", "vikings": "Vikings", "viking": "Viking", "colosseum": "Colosseum", "rome": "Rome", "moon": "Moon", "houston": "Houston", "sparta": "Sparta", "spartans": "Spartans", "shakespeare": "Shakespeare", "romeo": "Romeo", "juliet": "Juliet", "napoleon": "Napoleon", "russia": "Russia", "paris": "Paris", "moscow": "Moscow", "italy": "Italy", "pisa": "Pisa", "tv": "TV", "newton": "Newton", "isaac": "Isaac", "england": "England", "london": "London", "santa": "Santa", "santa's": "Santa's", "ben": "Ben", "big": "big", "pompeii": "Pompeii", "mona": "Mona", "lisa": "Lisa", "lisa's": "Lisa's", "leonardo": "Leonardo", "leonardo's": "Leonardo's", "florence": "Florence", "stonehenge": "Stonehenge", "bc": "BC", "troy": "Troy", "greek": "Greek", "greeks": "Greeks", "trojans": "Trojans", "trojan": "Trojan"}
raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", wav, "-ac", "1", "-ar", "24000", "-f", "s16le", "-"], capture_output=True, check=True).stdout; a = np.frombuffer(raw, np.int16) / 32768
total = round(d["speech_end"] * F) + hold; n = 24000 // F; E = np.array([np.sqrt((a[i * n:(i + 1) * n] ** 2).mean() + 1e-12) if i * n < len(a) else 0 for i in range(total + 2)]); E = np.clip(E / np.percentile(E[E > 0.01], 92), 0, 1.15) ** 0.8; E[E < 0.12] = 0
S = E.copy(); S[1:-1] = E[:-2] * .22 + E[1:-1] * .56 + E[2:] * .22
def cap(w):
    b = re.sub(r"[^\w'’-]", "", w); l = b.lower(); return names.get(l, "I" + l[1:] if l == "i" or l.startswith("i'") else l)
C = [{"w": cap(w["w"]), "f": round(w["t"] * F)} for w in W]; C[0]["f"] = 0
json.dump({"words": W, "captions": C, "energy": [round(float(x), 3) for x in S], "total": total, "fps": F}, open(".lab/data.json", "w")); print(total, "frames", round(total / F, 2), "s")
