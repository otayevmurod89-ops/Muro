"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("hook", "wagons", "crowd_murmur", -17); bed("night", "relax", "fire", -16)
a("hook", 0, "engine_idle", -6, 1.6); a("hook", 0, "whoosh_air", 2, .5); a("hook", .32, "squeak", 0, .35); a("hook", .42, "hit_low", 3); a("hook", .5, "crowd_gasp", -4, .8); a("hook", .76, "pop", 2); a("hook", 1.2, "horn", -8, .4)
a("cant", 0, "whoosh_quick", 2); a("cant", .05, "stomp_heavy", 3); a("cant", .08, "pop_c", 3); a("cant", .1, "hit_low", 2)
a("why", 0, "whoosh_short", 0); a("why", .1, "pop_soft", 2)
a("door", 0, "whoosh_short", 0); a("door", .5, "pop_b", 3); a("door", .55, "growl", -3, .9)
a("uhoh", 0, "chain_rattle", -2, .5); a("uhoh", .02, "stone_scrape", -4, .5); a("uhoh", .4, "hit_low", 4); a("uhoh", .75, "roar", 1, .9); a("uhoh", .1, "riser_fear", -10, .7)
a("roof", 0, "stomp_heavy", 3); a("roof", 0, "metal_creak", -4, .6); a("roof", .48, "pop", 3); a("roof", .95, "growl", -8, .6)
a("ticket", 0, "whoosh_short", 0); a("ticket", .3, "pop_b", 2); a("ticket", 1.5, "whoosh_quick", 0); a("ticket", 1.62, "stomp_heavy", 5); a("ticket", 1.62, "rocks_drop", -3, .7); a("ticket", 1.64, "hit_low", 4); a("ticket", 1.9, "crowd_laugh", -9, .7)
a("fact", 0, "bell_pop", 3); a("fact", 0, "transition", -2); a("wagons", 0, "whoosh_short", 0); a("wagons", .05, "cart", -7, .8); a("wagons", .16, "pop_c", 3); a("wagons", 1.1, "wood_creak", -5, .6); a("wagons", 1.5, "crowd_gasp", -12, .5)
a("night", 0, "transition", -2); [a("night", .3 + .6 * i, "snow_steps", -12, .4) for i in range(4)]; a("night", .1, "pop_soft", 2)
a("first", 0, "whoosh_short", -3); a("first", .7, "pop", 2); a("first", .5, "hit_low", -3)
a("tight", 0, "whoosh_short", -3); a("tight", .5, "squeak", -7, .3); a("tight", 1.02, "pop_b", 3); a("tight", 1.35, "squeeze", -6, .4)
a("pull", 0, "metal_crash", -7, .5); a("pull", .02, "hit_low", 3); a("pull", .05, "pop_c", 2); a("pull", .64, "pop_b", 2); a("pull", 1.65, "slap", -6, .2)
a("relax", 0, "whoosh_quick", 2); a("relax", .05, "bell_pop", 3); a("relax", .1, "engine_idle", -9, max(.8, D("relax") - .2)); a("relax", .5, "squeak", -10, .25); a("relax", 1.25, "horn", -11, .35); a("relax", max(.9, D("relax") - 1.25), "pop_c", 1); a("relax", 1.6, "crowd_laugh", -8, .9)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
