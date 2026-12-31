"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("hook", "confused", "crowd_murmur", -22); bed("night", "relax", "fire", -20)
a("hook", 0, "whoosh_quick", 1); a("hook", .1, "pop", 2); a("hook", 1.2, "bell_pop", 0); a("event", 0, "notify", 3); a("event", 1.22, "pop_c", 2); a("event", 1.4, "riser_fear", -9, 1.1)
a("fun", 0, "whoosh_short", 0); a("fun", .15, "pop", 3); a("fun", .55, "crowd_laugh", -13, .6); a("rome", 0, "transition", 0); a("rome", .1, "fanfare", -8, 1.4); a("rome", .1, "pop_c", 1)
a("sixty", 0, "march", -5, D("sixty")); a("sixty", 0, "hit_low", 2); a("sixty", .1, "pop", 2); a("sixty", .5, "sword_draw", -7)
a("decline", 0, "whoosh_quick", 2); a("decline", .05, "pop_b", 3); a("decline", .5, "whoosh_short", 0); a("decline", .8, "whoosh_short", -2)
a("accept", .1, "whoosh_short", -3); a("accept", .11, "click", 4); a("accept", .16, "bell_pop", 3); a("accept", .5, "crowd_gasp", -6)
a("delete", 0, "whoosh_short", 0); a("delete", .3, "stone_scrape", 0, .35); a("delete", .42, "whoosh_air", -2); a("delete", 1.0, "hit_low", 4); a("delete", 1.0, "rocks_drop", -3, .7); a("delete", .55, "pop", 2)
a("fact", 0, "bell_pop", 3); a("fact", 0, "transition", -2)
n = 15; e = D("stack") - .85
for i in range(n): a("stack", .1 + e * i / n, "stone_scrape" if i % 5 == 0 else "pop_soft", -4 + i * .3, .12 if i % 5 == 0 else None)
a("stack", 0, "riser", -8, D("stack") - .4); a("stack", D("stack") - .75, "bell_pop", 3); a("stack", D("stack") - .75, "hit_low", 1)
a("confused", 0, "whoosh_quick", 0); [a("confused", .15 + .22 * i, "pop", 1 + i) for i in range(3)]; a("confused", .3, "crowd_murmur", -5, D("confused") - .3)
a("night", 0, "transition", -3); a("night", .25, "wood_creak", -7, .5); a("night", 1.1, "wood_creak", -8, .5)
a("long", 0, "whoosh_short", -3); a("long", .35, "pop", 2); a("long", 1.1, "paper", -4, .6); a("long", 1.45, "pop_b", 3); a("fit", 0, "whoosh_short", -2); a("fit", .45, "pop", 2); a("fit", .9, "paper", -3, .5); a("fit", 1.4, "crowd_gasp", -7, .8); a("fit", 1.5, "hit_low", 0)
a("relax", 0, "whoosh_quick", 2); a("relax", .05, "sail_flap", -3, .5); a("relax", .3, "bell_pop", 3); a("relax", .5, "paper", -4, 1.2); a("relax", max(.9, D("relax") - 1.25), "pop", 2); a("relax", max(.9, D("relax") - 1.1), "crowd_laugh", -9, 1.1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
