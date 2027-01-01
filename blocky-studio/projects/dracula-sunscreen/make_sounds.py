"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("beach", "beach", "waves", -8); bed("night", "relax", "fire", -14); bed("baby", "burns", "fire", -12)
a("hook", 0, "whoosh_air", 2, .5); a("hook", .04, "hit_low", 4); a("hook", .06, "pop", 2); a("hook", .25, "sail_flap", -4, 1.2); a("hook", 1.1, "pop_b", 2)
a("baby", 0, "whoosh_quick", 2); a("baby", .05, "hit_low", 3); a("baby", .1, "sizzle", -3, 1.6); a("baby", .5, "sob", -4, 1.7)
a("burns", 0, "whoosh_short", 1); a("burns", .03, "hit_low", 4); a("burns", .05, "sizzle", -1, 1.5); a("burns", .8, "pop_c", 2)
a("spf", .05, "whoosh_short", 0); a("spf", .2, "hit_low", 5); a("spf", .24, "pop_c", 2); a("spf", 1.2, "bell_pop", 3); a("spf", 1.3, "crowd_gasp", -8, .7)
a("love", 0, "transition", -3); a("love", .1, "pop_b", 2); a("love", .9, "notify", 1); a("love", .95, "whoosh_air", -4, .5); a("love", 1.2, "sail_flap", -7, 1.0)
a("beach", 0, "whoosh_quick", 1); a("beach", .05, "bell_pop", 3); a("beach", .1, "seagulls", -9, 1.5); a("beach", .7, "pop_soft", 2)
a("book", 0, "bell_pop", 3); a("book", 0, "transition", -2); [a("book", .25 + .53 * i, "snow_steps", -12, .35) for i in range(6)]; a("book", 1.6, "pop_c", 2); a("book", 2.2, "crowd_murmur", -12, 1.1)
a("movie", 0, "transition", -1); a("movie", .05, "pop_b", 2); a("movie", .3, "crowd_gasp", -9, .8); a("movie", D("movie") - .62, "whoosh_air", 2, .6); a("movie", D("movie") - .6, "hit_low", 4)
a("night", 0, "transition", -2); [a("night", .3 + .6 * i, "snow_steps", -12, .4) for i in range(4)]; a("night", .1, "pop_soft", 2); a("night", 1.6, "wood_creak", -6, .6)
a("big", 0, "whoosh_short", -3); a("big", .6, "pop", 3); a("big", .7, "hit_low", -3)
a("push", 0, "whoosh_short", -3); a("push", .05, "pop_b", 2); a("push", .95, "pop_b", 3); a("push", 1.65, "pop_b", 4); a("push", 1.65, "hit_low", 1); [a("push", .25 + .6 * i, "squeak", -8, .3) for i in range(4)]
a("in", 0, "pop", 4); a("in", .02, "hit_low", 3); a("in", .8, "pop_c", 3)
a("relax", 0, "whoosh_quick", 2); a("relax", .05, "bell_pop", 3); [a("relax", .2 + .48 * i, "squeak", -7, .25) for i in range(4)]; a("relax", max(.8, D("relax") - 1.25), "pop_c", 1); a("relax", 1.3, "crowd_laugh", -8, .9)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", sorted({x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")}))
