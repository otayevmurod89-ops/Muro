"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; W = json.load(open(here + "/words.json")); W = W if isinstance(W, list) else W["words"]; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("fed", "fact", "wind", -23); bed("pyramid", "relax", "wind", -23)
a("fed", 0, "whoosh_quick", 1); a("fed", .3, "crunch", 5); a("fed", .3, "hit_low", 4); a("fed", .32, "splash", -2); a("fed", .62, "clock_ring", 0, max(.5, D("fed") - .62)); a("fed", .05, "scream", -13, .7); a("fed", .85, "crowd_gasp", -8)
a("sell", 0, "transition", 0); a("sell", .2, "bell_pop", 1); a("egypt", 0, "whoosh_air", -2); a("egypt", .1, "pop", 2); a("egypt", .7, "growl", -8)
a("sleep", 0, "whoosh_short", -2); a("sleep", .1, "snore", 0, D("sleep") - .1); a("six", 0, "snore", -7, .9); a("six", .6, "pop_soft", 3); a("six", .65, "clock_tick", 0); a("six", D("six") - .45, "bell_pop", 0)
a("rang", .1, "clock_ring", 4, D("rang") - .1); a("rang", .1, "hit_low", 2)
a("cats", 0, "whoosh_quick", 0); a("cats", .1, "cat_yowl", 0); a("cats", .55, "cat_yowl", -4); a("cats", 0, "rumble", -9, D("cats")); a("cats", 1.0, "pop", 2)
a("snooze", 0, "clock_ring", -4, .75); n0, n1 = .95, D("snooze") - .1
for k in range(9): a("snooze", n0 + k * (n1 - n0) / 9 * .82, "hit_low" if k % 2 == 0 else "punch", -3); a("snooze", n0 + k * (n1 - n0) / 9 * .82, "pop_b", -2)
a("fact", 0, "bell_pop", 3); a("moon", 0, "whoosh_air", 0); a("moon", .3, "pop", 2); a("moon", 0, "riser", -14, 1.2); a("pyramid", 0, "whoosh_short", 0); a("pyramid", .35, "pop_c", 2)
a("late", 0, "transition", 0); a("late", 0, "clock_tick", 1); a("late", .1, "snore", -6, 1.4); a("late", .6, "bell_pop", 0)
a("roll", 0, "whoosh_quick", 0); a("roll", 0, "stone_scrape", -10, D("roll")); a("roll", .4, "pop", 2); a("deliver", 0, "whoosh_short", 0); a("deliver", .22, "hit_low", 5); a("deliver", .22, "slap", -1); a("deliver", .3, "bell_pop", 0)
a("still", 0, "whoosh_short", -3); a("still", .05, "snore", 2, D("still")); a("caesar", 0, "transition", -1); a("caesar", .3, "pop", 2); a("caesar", 1.0, "clock_ring", -12, D("caesar") - 1.0)
a("ringing", 0, "clock_ring", -5, D("ringing")); a("ringing", 0, "whoosh_quick", -1); a("ringing", .5, "bubble_gurgle", -3); a("ringing", 1.5, "growl", -7)
a("bag", 0, "whoosh_short", 0); a("bag", .02, "bag_buzz", 0, D("bag") - .02); a("bag", .12, "pop", 1); a("bag", 1.35, "crowd_gasp", -7)
a("relax", 0, "whoosh_quick", 0); a("relax", .05, "clock_ring", -4, .9); a("relax", .3, "bell_pop", 1); a("relax", D("relax") - 1.25, "notify", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
