"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("hook", "hook", "waves", -14); bed("one", "one", "fire", -5); bed("what", "cry", "waves", -14); bed("fact", "bath", "waves", -14); bed("night", "relax", "waves", -16); bed("night", "relax", "fire", -18)
a("hook", 0, "whoosh_air", 2, .5); a("hook", .04, "hit_low", 4); a("hook", .06, "pop", 2); a("hook", .3, "crowd_murmur", -8, 1.5); a("hook", 1.1, "pop_b", 2); a("hook", 1.35, "sword_draw", -6, .4)
a("one", 0, "whoosh_quick", 2); a("one", .05, "hit_low", 3); a("one", .17, "pop_c", 4); a("one", .9, "wood_creak", -4, .6)
a("what", 0, "whoosh_short", 1); a("what", .04, "hit_low", 4); a("what", .1, "crowd_gasp", -5, .8)
a("cry", 0, "transition", -3); a("cry", .05, "sob", 0, 1.7); a("hook", 0, "seagulls", -12, 1.8); a("relax", .2, "oars", -5, 1.4); a("cry", .05, "pop_soft", 2); a("cry", .6, "pop_soft", 3); a("cry", 1.1, "pop_soft", 4); a("cry", .1, "splash", -12, .8); a("cry", 1.0, "splash", -12, .8)
a("knock", 0, "whoosh_short", 0); a("knock", .05, "pop_soft", 1); [a("knock", .36 + .3 * i, "wood_snap", -2, .12) for i in range(3)]
a("rob", 0, "wood_creak", -2, .5); a("rob", .05, "bell_pop", 3); a("rob", 1.15, "pop_b", 3); a("rob", 1.3, "crowd_laugh", -9, .8)
a("five", 0, "whoosh_quick", 1); [a("five", .17 + .09 * i, "pop", 1 + .5 * i) for i in range(5)]; a("five", .65, "notify", 2); a("five", .8, "squeak", -8, .25); a("five", 1.3, "squeak", -8, .25); a("five", 1.7, "splash", -14, .5)
a("fact", 0, "bell_pop", 3); a("fact", 0, "transition", -2)
a("bath", 0, "splash", -5, .8); a("bath", .15, "pop_c", 2); [a("bath", .35 + .3 * i, "squeak", -10, .2) for i in range(3)]
a("writer", 0, "whoosh_short", 0); a("writer", .1, "paper", -4, 1.0); a("writer", 1.15, "hit_low", 4); a("writer", 1.18, "pop_c", 3); a("writer", 1.4, "crowd_laugh", -9, .7)
a("night", 0, "transition", -2); [a("night", .3 + .6 * i, "snow_steps", -12, .4) for i in range(4)]; a("night", .1, "pop_soft", 2); a("night", 1.4, "wood_creak", -6, .6)
a("long", 0, "whoosh_short", -3); a("long", .7, "pop", 3); a("long", .5, "hit_low", -3)
a("deep", 0, "whoosh_short", -3); a("deep", .05, "pop_b", 2); a("deep", .76, "pop_b", 3); a("deep", 1.5, "pop_b", 4); a("deep", 1.5, "hit_low", 1); [a("deep", .2 + .5 * i, "wood_creak", -8, .4) for i in range(4)]
a("wet", 0, "splash", 1, 1.0); a("wet", .02, "hit_low", 3); a("wet", .9, "pop_c", 3)
a("relax", 0, "whoosh_quick", 2); a("relax", .05, "bell_pop", 3); a("relax", .15, "wood_creak", -6, .6); a("relax", .3, "splash", -4, .9); a("relax", 1.05, "splash", -5, .9); a("relax", max(.8, D("relax") - 1.25), "pop_c", 1); a("relax", 1.45, "crowd_laugh", -8, .6)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", sorted({x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")}))
