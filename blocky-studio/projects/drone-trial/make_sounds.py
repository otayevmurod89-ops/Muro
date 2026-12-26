"""usage: python make_sounds.py <info.json>"""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / 30, s["end"] / 30) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
D = lambda s: I[s][1] - I[s][0]
bed("film", "real", "wind", -20)
a("arrested", 0, "whoosh_quick", 1); a("arrested", .14, "metal_crash", 3); a("arrested", .14, "hit_low", 4); a("arrested", .25, "scream", -9, .9); a("arrested", 0, "drone_buzz", -8, D("arrested"))
a("film", 0, "transition", 0); a("film", 0, "drone_buzz", -13, D("film")); a("film", .4, "pop", 1); a("swiss", 0, "whoosh_air", -2); a("swiss", .25, "bell_pop", 2); a("swiss", 0, "drone_buzz", -14, 1.6)
a("flew", 0, "whoosh_short", 0); a("flew", 0, "crowd_murmur", -8, D("flew")); a("flew", 0, "drone_buzz", -10, D("flew"))
for k in range(5): a("flew", .15 + k * .3, "metal_crash", -11)
a("flew", 1.1, "pop_b", 3); a("ran1", 0, "scream", -7, 1.1); a("ran1", 0, "rumble", -8, 1.2); a("ran1", .35, "pop", 2); a("ran2", 0, "scream", -8, 1.0); a("ran2", 0, "rumble", -8, 1.0); a("ran2", .3, "pop_c", 2)
for s in ("ran1", "ran2"):
    for k in range(5): a(s, .05 + k * .2, "stomp_heavy", -8)
a("judge", 0, "transition", 0); a("judge", .35, "whoosh_quick", -2); a("judge", .98, "bell_pop", 2); a("judge", 1.0, "crowd_gasp", -4)
a("battery", 0, "whoosh_short", -1); a("battery", .7, "notify", 0); a("battery", 1.05, "notify", -1); a("battery", 1.45, "power_down", 2)
a("guilty", .16, "hit_low", 5); a("guilty", .16, "wood_snap", 4); a("guilty", .5, "hit_low", 3); a("guilty", .5, "wood_snap", 1); a("guilty", .2, "crowd_gasp", -4)
a("fact", 0, "bell_pop", 2); a("fact", .8, "chicken_cluck", -2); a("real", 0, "whoosh_short", -2); a("real", .3, "chicken_cluck", 0); a("real", 1.2, "chicken_cluck", 1); a("real", 2.15, "pop", 4); a("real", 2.3, "crowd_gasp", -5)
a("lost", 0, "power_down", 1); a("lost", .1, "chicken_cluck", 1); a("locked", 0, "whoosh_quick", 0); a("locked", .42, "metal_crash", 2); a("locked", .8, "metal_creak", -2, .5); a("locked", .5, "pop_b", 2)
a("with", 0, "whoosh_short", -3); a("with", .2, "chicken_cluck", -2); a("with", .5, "pop_soft", 1); a("morning", 0, "bell_pop", -1); a("morning", .85, "pop", 4); a("morning", .95, "chicken_cluck", -1)
a("whose", 0, "whoosh_quick", -3); a("whose", .3, "pop_soft", 1); a("whose", .8, "pop_soft", 1); a("whose", 1.1, "drone_buzz", -9, max(.4, D("whose") - 1.1)); a("whose", D("whose") - 1.1, "notify", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if x["type"] != "hit" and not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
