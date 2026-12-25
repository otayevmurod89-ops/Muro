"""usage: python make_sounds.py <info.json>"""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / 30, s["end"] / 30) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
D = lambda s: I[s][1] - I[s][0]
bed("deliver", "wardrobe", "wind", -17)
a("wrong", 0, "rocks_drop", 1); a("wrong", 0, "rumble", -4, 1.2); a("wrong", 0, "scream", -9, 1.0)
for k in range(4): a("wrong", .1 + k * .15, ["hit_low", "stomp_heavy"][k % 2], 1)
a("deliver", 0, "transition", 0); a("deliver", .3, "slap", 1); a("england", 0, "slip_whoosh", 1); a("england", .42, "hit_low", 5); a("england", .43, "wood_snap", -2); a("england", .5, "crowd_gasp", -7); a("date", 0, "bell_pop", 2); a("date", .5, "pop_soft", 1)
a("box", 0, "whoosh_short", -1); a("box", .2, "wood_creak", 0); a("box", .5, "pop_b", 3); a("box", 1.0, "squeak", -5); a("nowords", 0, "paper", 4); a("nowords", 1.0, "pop_c", 0)
a("dig", 0, "whoosh_quick", 0); a("dig", .05, "pop", 3); a("dig", .1, "mud_squelch", 1); a("dig", .65, "mud_squelch", 0); a("lift", 0, "whoosh_quick", 0); a("lift", .05, "pop_b", 3); a("lift", .05, "stone_scrape", 0, .9); a("lift", .92, "stomp_heavy", 5); a("lift", .92, "hit_low", 3)
a("key", 0, "whoosh_quick", 0); a("key", .05, "pop_c", 3); a("key", .3, "click", 4); a("key", 1.0, "chicken_cluck", -9); a("fact", 0, "bell_pop", 2); a("fact", 0, "whoosh_air", -3); a("lock", 0, "whoosh_short", -1); a("lock", 1.1, "pop", 2); a("lock", 1.68, "pop_c", 2); a("lock", D("lock") - .1, "stomp_heavy", 5); a("lock", D("lock") - .1, "click", 5); a("click", 0, "whoosh_quick", -2); a("click", .5, "pop_soft", 1)
a("perfect", 0, "crowd_cheer", -6, D("perfect")); a("perfect", .05, "fanfare", -9, 1.0); a("leftover", 0, "whoosh_short", -1); a("leftover", .8, "power_down", -5); a("leftover", .8, "pop_b", 2)
a("lean", 0, "stone_scrape", 0, .5); a("lean", .42, "stomp_heavy", 1); a("fall", 0, "stone_creak", 0, .4); a("fall", .1, "rocks_drop", 2); a("fall", .2, "rumble", -1, 1.0)
for k in range(5): a("fall", .3 + k * .15, ["hit_low", "stomp_heavy"][k % 2], 2)
a("today", 0, "transition", 0); a("today", .1, "crowd_murmur", -10, D("today") - .1); a("today", .4, "camera_shutter", -2); a("today", .9, "camera_shutter", -3); a("today", 1.22, "pop", 1)
a("wardrobe", 0, "whoosh_quick", -1); a("wardrobe", 1.0, "bell_pop", 2); a("wardrobe", D("wardrobe") - .85, "notify", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if x["type"] != "hit" and not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
