"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("hook", "quit", "crowd_murmur", -22); bed("night", "relax", "fire", -20)
a("hook", 0, "whoosh_quick", 1); a("hook", .1, "pop", 2); a("hook", 1.0, "bell_pop", 0); a("app", 0, "notify", 3); a("app", .25, "pop_b", 3); a("app", 1.18, "pop_b", 4); a("app", 1.25, "crowd_laugh", -12, .5)
a("no", 0, "whoosh_short", 0); a("no", .4, "hit_low", 2); a("no", .42, "crowd_gasp", -6); a("london", 0, "transition", 0); a("london", .1, "fanfare", -8, 1.3); a("london", .1, "pop_c", 1)
a("romeo", 0, "whoosh_short", -2); a("romeo", .1, "pop", 1); a("romeo", 1.4, "sizzle", -10, 1.4); a("romeo", 2.17, "whoosh_air", 0); a("romeo", 2.3, "bell_pop", 3)
a("eggs", 0, "crowd_panic", -8, D("eggs")); a("eggs", .05, "pop", 2); [a("eggs", .16 + .11 * i, "egg_crack" if i % 2 else "splat", -3 - i % 3) for i in range(11)]
a("hungry", 0, "whoosh_short", 0); a("hungry", 0, "sizzle", -8, D("hungry")); a("hungry", .32, "whoosh_air", -3); a("hungry", .74, "egg_crack", 2); a("hungry", .8, "pop_b", 3); a("hungry", 1.05, "slurp", -4, .5)
a("fact", 0, "bell_pop", 3); a("fact", 0, "transition", -2); a("fact", .3, "scrub_brush", -14, 1.9); a("fact", .66, "pop", 2)
[a("none", .1 + .11 * i, "pop_c", -1 + i * .5) for i in range(6)]; a("none", .76, "hit_low", 2); a("none", .8, "crowd_laugh", -11, .8)
a("quit", 0, "whoosh_short", 0); a("quit", .8, "power_down", 0); a("quit", .85, "pop_b", 3)
a("night", 0, "transition", -3); a("night", .25, "wood_creak", -7, .5); a("night", 1.1, "wood_creak", -8, .5)
a("pull", 0, "whoosh_short", -3); a("pull", .35, "pop", 2); a("pull", .7, "squeak", -6, .3); a("pull", 1.15, "pop_b", 3); a("pull", 1.6, "squeak", -5, .3); a("harder", 0, "whoosh_short", -2); a("harder", .25, "pop", 2); a("harder", .7, "squeak", -4, .35); a("harder", 1.72, "crowd_gasp", -7, .8); a("harder", 1.75, "hit_low", 0)
a("relax", 0, "whoosh_quick", 2); a("relax", .0, "wood_creak", -3, .5); a("relax", .05, "pop_soft", 5); a("relax", .1, "hose_spray", -10, .8); a("relax", .35, "bell_pop", 3); a("relax", max(.9, D("relax") - 1.25), "pop", 2); a("relax", max(.9, D("relax") - 1.1), "crowd_laugh", -9, 1.1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
