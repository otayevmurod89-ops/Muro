"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("hook", "reply", "wind", -24); bed("night", "relax", "fire", -20)
a("hook", 0, "crowd_cheer", -7, 1.0); a("hook", 0, "hit_low", 2); [a("hook", .35 + .75 * i, "chain_rattle", -8, .3) for i in range(3)]
a("warmup", 0, "whoosh_short", 0); a("warmup", 0, "notify", 2); a("warmup", .45, "pop", 3)
a("thisis", 0, "hit_low", 4); a("thisis", 0, "stomp_heavy", 0); a("thisis", .32, "hit_low", 4); a("thisis", .32, "stomp_heavy", 1)
a("kick", 0, "riser_burst", -8, .4); a("kick", .38, "punch", 5); a("kick", .4, "metal_crash", 0, .7); a("kick", .6, "whoosh_air", 0); a("kick", 1.0, "metal_crash", -6, .5)
a("sparta", 0, "transition", 0); a("sparta", .1, "fanfare", -8, 1.3); a("sparta", .15, "march", -8, 1.4)
a("bar", 0, "whoosh_short", 0); a("bar", .1, "metal_creak", -6, .5); a("bar", .5, "metal_crash", -9, .3); a("bench", 0, "whoosh_quick", 1); a("bench", .1, "pop_b", 2); a("bench", .2, "wood_creak", -5, .4); a("me", 0, "whoosh_quick", 3); a("me", .1, "pop_c", 3); a("me", .25, "scream", -14, .5)
a("contract", 0, "whoosh_short", 0); a("contract", .1, "paper", 0, 1.0); a("contract", 1.0, "paper", -3, .6); a("contract", 1.45, "bell_pop", 2)
a("no", 0, "hit_low", 5); a("no", .03, "pop", 3); a("no", .45, "crowd_gasp", -9, .5)
a("fact", 0, "bell_pop", 3); a("fact", 0, "transition", -2); a("threat", 0, "thunder", -7, 1.5); a("threat", .05, "pop_c", 3); a("threat", 1.0, "riser_fear", -9, .9)
a("reply", 0, "whoosh_quick", 0); a("reply", .15, "stone_scrape", -3, .5); a("reply", .6, "riser", -9, 1.1); a("reply", 1.72, "whoosh_short", 1); a("reply", 1.9, "hit_low", 4); a("reply", 1.95, "bell_pop", 2); a("reply", 2.05, "crowd_cheer", -10, .5)
a("night", 0, "transition", -3); a("night", .25, "snow_steps", -7, 1.6)
a("tight", 0, "whoosh_short", -3); a("tight", .4, "pop", 2); a("tight", .7, "squeak", -6, .3); a("tight", 1.5, "pop_b", 3); a("slip", 0, "whoosh_short", -2); a("slip", .5, "pop", 2); a("slip", 1.2, "squeak", -5, .3); a("slip", 1.72, "hit_low", 0); a("slip", 1.85, "pop_b", 2); a("slip", 2.2, "squeeze", -5, .4)
a("relax", 0, "whoosh_quick", 2); a("relax", .05, "sail_flap", -3, .5); a("relax", .3, "bell_pop", 3); a("relax", .7, "squeak", -8, .3); a("relax", 1.36, "pop", 6); a("relax", 1.38, "fizzle", -8, .5); a("relax", max(.9, D("relax") - 1.2), "pop_c", 1); a("relax", 1.9, "crowd_laugh", -8, .8)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
