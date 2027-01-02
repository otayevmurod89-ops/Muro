"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
W = json.load(open(here + "/words.json"))["words"]; w = lambda s, i: W[i]["t"] - I[s][0]
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
a("bolt", 0, "pop_soft", 0); a("bolt", w("bolt", 9), "metal_creak", -8, .6); a("bolt", w("bolt", 9) + .5, "click", 2); a("bolt", w("bolt", 9) + .6, "wood_creak", -3, 1)
a("pins", 0, "whoosh_short", 0); a("pins", .3, "hit_low", 0); [a("pins", w("pins", 18) + .1 * i, "pop", -2 + .5 * i) for i in range(5)]
a("block", 0, "whoosh_quick", -3); a("block", w("block", 25), "notify_low", 2); [a("block", w("block", 26) + .2 * i, "click", 0) for i in range(4)]
a("key", 0, "whoosh_short", -2); d = w("key", 40) - .1; a("key", .1, "metal_creak", -12, d); [a("key", .1 + d * u, "click", 2) for u in (.3, .42, .54, .66, .78)]; a("key", d + .1, "bell_pop", 4)
a("turn", 0, "whoosh_short", -2); a("turn", w("turn", 46), "metal_creak", -8, .5); a("turn", w("turn", 46) + .5, "click", 5); a("turn", w("turn", 46) + .5, "pop_b", 2); a("turn", w("turn", 49), "wood_creak", -2, 1.1); a("turn", w("turn", 51) + .2, "bell_pop", 3)
json.dump(L, open(here + "/sounds.json", "w"), indent=1); S = os.path.join(here, "../../sfx"); print(len(L), "sounds", sorted({e["type"] for e in L if not os.path.exists(f"{S}/{e['type']}.wav")}))
