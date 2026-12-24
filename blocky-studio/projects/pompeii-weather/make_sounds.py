"""usage: python make_sounds.py <info.json>"""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / 30, s["end"] / 30) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
D = lambda s: I[s][1] - I[s][0]
bed("sunny", "sunny", "rumble", -4); bed("sunny", "sunny", "crowd_panic", -7); bed("weather", "wind", "jungle_birds", -13); bed("beach", "beach", "waves", -6); bed("beach", "beach", "seagulls", -9); bed("cough", "nobody", "crowd_murmur", -14); bed("yell", "ran", "rumble", -9); bed("ran", "ran", "crowd_panic", -3); bed("madeit", "madeit", "waves", -5); bed("emperor", "emperor", "crowd_cheer", -6); bed("said", "said", "rumble", -9)
a("sunny", 0, "explosion", -2); a("sunny", 0, "hit_low", 4); a("sunny", .9, "bell_pop", -1); a("weather", 0, "transition", 0); a("weather", .15, "pop_c", 3); a("travel", 0, "zap", 0); a("travel", 0, "transition", 2); a("travel", .76, "hit", 3)
a("easy", 0, "whoosh_quick", 0); a("easy", .8, "bell_pop", 1); a("skies", 0, "pop", 3); a("wind", 0, "whoosh_air", 1); a("wind", .15, "pop_b", 3); a("beach", 0, "pop_soft", 3)
a("cough", 0, "whoosh_short", -3); a("cough", .3, "riser_fear", -9, .35); a("cough", .62, "cannon_boom", -3); a("cough", .64, "rumble", 0, .8); a("word", 0, "paper", 4); a("word", 1.3, "squeak", -4); a("word", 2.0, "hit", 2)
a("yell", 0, "whoosh_quick", 1); a("yell", .1, "stone_creak", -2); a("yell", .8, "riser", -8, 1.5); a("nobody", 0, "power_down", -5)
for k in range(3): a("nobody", .4 + k * .16, "pop_soft_in", 2)
a("nobody", .8, "goat", -7); a("pizza", 0, "whoosh_quick", 1); a("pizza", .4, "fanfare", -8, .9); a("pizza", .58, "hit", 3); a("ran", 0, "slip_whoosh", 3); a("ran", 0, "explosion", -4); a("ran", .05, "march", 0, D("ran")); a("ran", .1, "stomp_heavy", 2)
a("madeit", 0, "transition", 0); a("madeit", .2, "oars", 1, 1.0); a("madeit", .4, "chew", 2, .8); a("emperor", 0, "fanfare", -5, 1.3); a("emperor", .55, "bell_pop", 2); a("phone", 0, "notify", 3); a("phone", .35, "click", 4)
a("said", 0, "whoosh_short", -2); a("said", 1.35, "hit", 4); a("said", 1.37, "hit_low", 4); a("said", 1.5, "power_down", -3); a("said", D("said") - .7, "notify_low", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if x["type"] != "hit" and not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
