"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
W = json.load(open(here + "/words.json")); W = W if isinstance(W, list) else W["words"]; w = lambda s, i: W[i].get("t", W[i].get("start")) - I[s][0]
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("beach", "juice", "waves", -9); bed("night", "honest", "fire", -14); bed("baby", "burns", "fire", -12)
a("sun", 0, "whoosh_air", 1, .5); a("sun", .05, "hit_low", 3); [a("sun", .15 + .33 * i, "snow_steps", -9, .3) for i in range(10)]; a("sun", .2, "sizzle", -9, 3.0); a("sun", .6, "sail_flap", -7, 1.2); a("sun", w("sun", 5), "hit_low", 3); a("sun", w("sun", 5), "pop_c", 2)
a("baby", 0, "whoosh_quick", 0); a("baby", .05, "hit_low", 2); a("baby", .1, "sizzle", -4, 2.2); a("baby", 1.5, "sob", -5, 1.5)
a("burns", 0, "whoosh_short", 0); a("burns", .03, "hit_low", 3); a("burns", .05, "sizzle", -2, 2.3); a("burns", w("burns", 18), "pop_c", 2)
a("gift", 0, "transition", -3); a("gift", .25, "sail_flap", -8, 1.2); a("gift", w("gift", 29), "notify", 2); a("gift", w("gift", 29) + .03, "bell_pop", 2)
a("spf", .05, "whoosh_short", 0); a("spf", .2, "hit_low", 4); a("spf", w("spf", 32), "pop_c", 3); a("spf", w("spf", 32) + .1, "crowd_gasp", -8, .7)
a("cream", 0, "whoosh_short", -3); a("cream", .03, "pop_b", 2); a("cream", w("cream", 34), "pop_soft", 1)
a("bottle", 0, "whoosh_quick", -2); [a("bottle", .1 + .26 * i, "squeak", -8, .2) for i in range(6)]; a("bottle", .15, "splash", -11, .8); a("bottle", w("bottle", 40), "pop_b", 2)
a("door", 0, "wood_creak", -2, .8); [a("door", .5 + .66 * i, "snow_steps", -10, .35) for i in range(4)]; a("door", w("door", 49), "hit_low", 2); a("door", w("door", 49), "pop_c", 2)
a("love", 0, "transition", -4); a("love", w("love", 51), "pop_b", 2); a("love", w("love", 54), "bell_pop", 3); a("love", w("love", 54) - .1, "whoosh_air", -4, .5); a("love", w("love", 55), "sail_flap", -8, 1.0)
a("beach", 0, "whoosh_quick", 0); a("beach", .1, "seagulls", -11, 1.8); a("beach", w("beach", 65), "bell_pop", 3)
a("juice", 0, "whoosh_short", -3); a("juice", w("juice", 70), "pop_c", 2)
a("night", 0, "transition", -2); [a("night", .3 + .62 * i, "snow_steps", -12, .4) for i in range(6)]; a("night", .1, "pop_soft", 1); a("night", 3.2, "wood_creak", -6, .6)
a("big", 0, "whoosh_short", -4); a("big", w("big", 91), "pop", 3); a("big", w("big", 91), "hit_low", -3); a("big", w("big", 93), "pop_b", 3); [a("big", .5 + .9 * i, "squeak", -9, .3) for i in range(3)]
a("push", 0, "whoosh_short", -4); a("push", .05, "pop_b", 2); a("push", w("push", 97), "pop_b", 2); a("push", w("push", 101), "pop_c", 4); a("push", w("push", 101), "hit_low", 1); [a("push", .25 + .7 * i, "squeak", -8, .3) for i in range(5)]
a("almost", .08, "pop_b", 2); [a("almost", .2 + .45 * i, "squeak", -8 + i, .3) for i in range(4)]
a("in", 0, "pop", 4); a("in", .02, "hit_low", 2); a("in", w("in", 107), "pop_c", 3)
a("relax", 0, "whoosh_quick", 1); a("relax", .05, "bell_pop", 3); [a("relax", .3 + .5 * i, "squeak", -8, .25) for i in range(4)]; a("relax", w("relax", 114), "pop_c", 2)
a("honest", 0, "whoosh_short", -3); a("honest", w("honest", 117), "pop_c", 1); [a("honest", .3 + .5 * i, "squeak", -9, .25) for i in range(3)]; a("honest", D("honest") - .75, "pop", 4); a("honest", D("honest") - .73, "squeak", -3, .3); a("honest", D("honest") - .7, "crowd_laugh", -7, .7)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", sorted({x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")}))
