"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
W = json.load(open(here + "/words.json")); W = W if isinstance(W, list) else W["words"]; w = lambda s, i: W[i].get("t", W[i].get("start")) - I[s][0]
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("raid", "raid", "fire", -6); bed("one", "one", "fire", -7); bed("reviews", "reviews", "waves", -14); bed("what", "rule", "waves", -14); bed("bath", "bath", "waves", -15); bed("booked", "booked", "waves", -14); bed("night", "honest", "waves", -16); bed("night", "honest", "fire", -18)
a("raid", 0, "crowd_gasp", -5, .9); a("raid", .05, "hit_low", 2); a("raid", 0, "march", -8, 3.4); a("raid", .5, "sword_draw", -8, .4); a("raid", w("raid", 6), "hit_low", 2); a("raid", w("raid", 6), "pop_c", 2); a("raid", 1.0, "crowd_murmur", -9, 2.2)
a("reviews", 0, "transition", -3); a("reviews", .3, "seagulls", -13, 1.8); a("reviews", w("reviews", 18), "notify", 2); a("reviews", w("reviews", 18) + .03, "pop", 2)
a("one", 0, "whoosh_quick", 0); a("one", .17, "pop_c", 4); a("one", .05, "hit_low", 2); a("one", 1.6, "wood_creak", -5, .6); a("one", w("one", 25), "hit_low", 3); a("one", w("one", 25), "pop_b", 2)
a("what", 0, "whoosh_short", 0); a("what", w("what", 27), "hit_low", 3); a("what", w("what", 27), "pop_c", 1); a("what", .1, "crowd_gasp", -7, .8); a("what", w("what", 29), "sob", -6, 1.2)
a("cry", 0, "transition", -4); a("cry", .05, "sob", -1, 1.9); a("cry", .05, "pop_soft", 2); a("cry", w("cry", 37) - .25, "pop_soft", 3); a("cry", w("cry", 38) - .1, "pop_soft", 4); a("cry", .1, "splash", -12, .8); a("cry", 1.1, "splash", -12, .8)
a("rule", 0, "whoosh_short", -1); a("rule", .25, "wood_snap", -3, .15); a("rule", w("rule", 43), "bell_pop", 2)
a("knock", 0, "whoosh_short", 0); a("knock", .05, "pop_soft", 1); [a("knock", w("knock", 50) + .02 + .3 * i, "wood_snap", -2, .12) for i in range(3)]; a("knock", w("knock", 50), "pop_b", 0)
a("rob", 0, "wood_creak", -2, .5); a("rob", .05, "bell_pop", 2); a("rob", w("rob", 56), "pop_b", 3); a("rob", w("rob", 56) + .2, "crowd_laugh", -11, .6)
a("wipe", 0, "whoosh_short", -3); a("wipe", w("wipe", 58), "pop_c", 2); a("wipe", w("wipe", 58), "hit_low", 0)
[a("feet", .1 + .21 * i, "squeak", -9, .15) for i in range(6)]; a("feet", .05, "pop_soft", 2)
a("dishes", 0, "whoosh_quick", -3); a("dishes", .1, "pop_b", 2); a("dishes", .2, "splash", -12, .6); a("dishes", .4, "squeak", -8, .2); a("dishes", .8, "squeak", -8, .2)
a("bath", 0, "splash", -5, .8); a("bath", w("bath", 71), "pop_c", 2); [a("bath", .4 + .35 * i, "squeak", -10, .2) for i in range(3)]
a("five", 0, "whoosh_quick", 0); [a("five", .17 + .09 * i, "pop", .5 * i) for i in range(5)]; a("five", .65, "notify", 2); a("five", 1.3, "squeak", -10, .25)
a("fans", 0, "transition", -3); a("fans", 0, "crowd_murmur", -5, 2.1); a("fans", .3, "crowd_laugh", -10, 1.2); a("fans", w("fans", 81), "pop_c", 2)
a("booked", 0, "whoosh_short", -1); a("booked", w("booked", 87), "bell_pop", 3); a("booked", w("booked", 90), "crowd_laugh", -10, .7)
a("night", 0, "transition", -2); [a("night", .3 + .6 * i, "snow_steps", -12, .4) for i in range(6)]; a("night", .1, "pop_soft", 1); a("night", 3.0, "wood_creak", -6, .6)
a("hands", 0, "whoosh_short", -4); a("hands", w("hands", 106), "pop_b", 2); a("hands", .6, "wood_creak", -8, .5)
a("long", 0, "whoosh_short", -4); a("long", w("long", 109), "pop", 3); a("long", w("long", 109), "hit_low", -3); a("long", w("long", 112), "pop_b", 3); a("long", 1.0, "wood_creak", -8, .5)
a("deep", .03, "pop_b", 2); a("deep", w("deep", 116), "pop_c", 4); a("deep", w("deep", 116), "hit_low", 1); a("deep", w("deep", 117), "pop_b", 3); [a("deep", .2 + .5 * i, "wood_creak", -8, .4) for i in range(4)]
a("wet", 0, "splash", 0, 1.0); a("wet", .02, "hit_low", 2); a("wet", w("wet", 122), "pop_c", 3)
a("relax", 0, "whoosh_quick", 1); a("relax", .05, "bell_pop", 3); a("relax", .2, "oars", -6, 2.2); a("relax", .3, "splash", -6, .9); a("relax", 1.05, "splash", -7, .9); a("relax", w("relax", 130), "pop_c", 2)
a("honest", 0, "whoosh_short", -3); a("honest", .3, "oars", -8, 2.0); a("honest", w("honest", 134), "pop_c", 2); a("honest", w("honest", 139) + .2, "splash", -4, .9); a("honest", w("honest", 139) + .25, "crowd_laugh", -7, .9)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", sorted({x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")}))
