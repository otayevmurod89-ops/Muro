"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("gps", "land", "waves", -10); bed("gps", "land", "wood_creak", -14); bed("claim", "no", "waves", -12); bed("fact", "fact", "waves", -9); bed("wrong", "throw", "waves", -13)
a("gps", 0, "whoosh_quick", 1); a("gps", .1, "pop", 3); a("gps", .5, "crowd_gasp", -8); a("uturn", 0, "bell_pop", 2); a("uturn", .15, "notify", 1); a("uturn", .3, "hit_low", 1)
a("spain", 0, "transition", 0); a("spain", .1, "seagulls", -5, 1.6); a("spain", .15, "pop_c", 1); a("india", 0, "whoosh_short", -1); a("india", .35, "pop", 2); a("east", 0, "notify", 2); a("east", .1, "bell_pop", 0)
a("west", 0, "whoosh_air", 1); a("west", .1, "sail_flap", 1); a("west", .1, "fog_horn", -6, 1.0); a("recalc", 0, "loading_anim", 0, D("recalc")); a("recalc", 0, "power_down", -4)
a("land", 0, "transition", 0); a("land", .1, "seagulls", -4, 2.0); a("land", .1, "pop", 1); a("land", .85, "bell_pop", 1); a("claim", 0, "whoosh_quick", 1); a("claim", .2, "hit_low", 4); a("claim", .25, "fanfare", -4, D("claim") - .25)
a("no", 0, "notify_low", 3); a("no", .02, "hit_low", 4); a("fact", 0, "bell_pop", 3); a("fact", 1.3, "pop_b", 2); a("fact", .4, "sail_flap", -4); a("wrong", 0, "whoosh_short", -1); a("wrong", .1, "squeak", -8); a("wrong", 1.3, "pop_c", 3); a("wrong", 1.35, "hit_low", 1)
a("star", 0, "whoosh_short", -2)
for k in range(8): a("star", .9 + k * .11, "click", -3)
a("star", max(.6, D("star") - .85), "pop", 4); a("throw", .1, "growl", -8, .5); a("throw", .5, "whoosh_air", 3); a("throw", .6, "crowd_gasp", -5); a("throw", D("throw") - .12, "splash", 2)
a("deep", 0, "bubble_gurgle", -1, D("deep")); a("deep", 0, "rumble", -10, D("deep")); a("deep", 0, "notify", 0); a("deep", 1.2, "notify", 0); a("deep", 1.2, "whoosh_air", -4); a("deep", 2.3, "notify_low", 3); a("deep", 2.3, "hit_low", 3)
a("arrived", 0, "bubble_gurgle", 0, D("arrived")); a("arrived", .5, "hit_low", 1); a("arrived", .15, "bell_pop", 1); a("arrived", 1.0, "riser_fear", -10, 1.0); a("arrived", D("arrived") - 1.25, "notify", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
