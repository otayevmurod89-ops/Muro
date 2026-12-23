"""Sound plan: every effect hangs on a shot start or a spoken word. usage: python make_sounds.py <info.json>"""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__)); W = json.load(open(here + "/words.json"))["words"]; I = {s["id"]: (s["start"] / 30, s["end"] / 30) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
# beds
bed("chase", "builder", "crowd_murmur", -10); bed("machine", "home", "wind", -10); bed("straight", "mayor", "crowd_murmur", -13); bed("push", "toohard", "wind", -8); bed("otherway", "who", "crowd_murmur", -10)
# hook
a("chase", 0, "hit_low", 4); a("chase", 0, "alarm", -10, 1.2); a("chase", .05, "whistle_blow", -4); a("chase", .3, "crowd_panic", -8, 1.1); a("chase", .1, "march", -4, 1.0)
a("cuffed", 0, "whoosh_quick", 2); a("cuffed", .06, "chain_rattle", 2); a("snap", 0, "whoosh_short", 0); a("snap", .15, "riser_burst", -10, .8); a("snap", .95, "stone_scrape", 0); a("snap", 1.1, "hit", 5); a("snap", 1.15, "rocks_drop", -4)
a("builder", 0, "whoosh_quick", 0); a("builder", .3, "pop_c", 3)
a("machine", 0, "transition", 3); a("machine", 0, "zap", 0); a("machine", .35, "power_down", -2); a("machine", .5, "fizzle", -2); a("machine", .9, "zap", -6)
a("year", 0, "whoosh_air", 0); a("year", .35, "hit", 3); a("year", 1.2, "cart", -8)
a("problem", 0, "whoosh_quick", 0); a("problem", .3, "crowd_gasp", -4); a("lean", 0, "whoosh_short", -2); a("lean", .35, "stone_creak", 3); a("lean", .6, "rumble", -4, 1.4); a("lean", 1.4, "rocks_drop", -5)
a("helped", 0, "whoosh_quick", 2); a("helped", .25, "pop_soft", 3); a("jacks", 0, "hit", 2); a("jacks", .08, "metal_creak", -1); a("jacks", .3, "click", 4); a("rope", 0, "whoosh_short", 2); a("rope", .05, "squeeze", 0); a("coffee", 0, "pop_b", 3); a("coffee", .1, "slurp", 2); a("coffee", .55, "bell_pop", 0)
a("home", 0, "whoosh_quick", 0); a("home", .3, "riser", -6, .7); a("home", 1.0, "zap", 2); a("home", 1.02, "transition", 2)
# straight
a("straight", 0, "hit_low", 3); a("straight", .1, "bell_pop", 0); a("arrive", 0, "whoosh_quick", 0); a("arrive", .1, "pop_soft_in", 2); a("lookup", .12, "whoosh_air", 0)
a("nophoto", 0, "whoosh_short", -2); a("nophoto", .4, "power_down", -5); a("posed", 0, "whoosh_quick", -2); a("posed", .9, "pop_soft", 3)
for s in ("souvenir", "pizzaclosed"): a(s, 0, "whoosh_quick", 0); a(s, .66, "hit", 4); a(s, .68, "wood_snap", -4)
a("mayor", 0, "notify", 0); a("mayor", .1, "sob", 2, 1.3); a("mayor", .5, "camera_shutter", -2); a("fact", 0, "transition", 0); a("fact", .55, "pop_c", 3); a("fact", 1.0, "bell_pop", 0); a("years", 0, "clock_tick", 2, I["years"][1] - I["years"][0]); a("years", 0, "riser", -10, I["years"][1] - I["years"][0])
# again
a("push", 0, "zap", -2); a("push", 0, "transition", 2); a("push", .9, "stone_scrape", 0); a("push", .5, "squeeze", -2); a("toohard", 0, "whoosh_quick", 0); a("toohard", .35, "stone_creak", 4); a("toohard", .75, "rumble", 0, .8); a("toohard", 1.03, "explosion", -8); a("toohard", 1.05, "rocks_drop", 0)
a("otherway", 0, "hit_low", 4); a("otherway", .5, "pop_b", 2); a("love", 0, "crowd_cheer", 0, 2.2); a("love", 0, "whoosh_quick", 0)
for k in range(4): a("photos", .02 + k * .25, "camera_shutter", 2)
a("pizzas", 0, "whoosh_short", 0); a("pizzas", .32, "pop", 4); a("pizzas", .54, "pop_b", 4); a("medal", 0, "fanfare", -4, 1.6); a("medal", .6, "bell_pop", 2)
a("found", 0, "paper", 4); a("found", .45, "riser_fear", -6, .9); a("found", .62, "hit", 3); a("who", 0, "whoosh_quick", 0); a("who", .3, "chain_rattle", -4); a("who", I["who"][1] - I["who"][0] - .4, "whistle_blow", -4); a("who", I["who"][1] - I["who"][0] - .3, "hit_low", 4)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds"); print([x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
