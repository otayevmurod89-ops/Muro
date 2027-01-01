"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
W = json.load(open(here + "/words.json")); W = W if isinstance(W, list) else W["words"]; w = lambda s, i: W[i].get("t", W[i].get("start")) - I[s][0]
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
P = ["pop", "pop_b", "pop_c", "pop_soft"]
bed("night", "yes", "fire", -14); bed("attack", "charge", "march", -12)
for t, g in [(.72, 1), (1.5, 0), (2.3, 2)]: a("hit", t - .14, "whoosh_quick", -4); a("hit", t, "sword_clash", -4 + g); a("hit", t, "hit_low", -3)
a("gift", 0, "whoosh_short", -3); t = w("gift", 19); a("gift", t - .32, "whoosh_air", -1, .4); a("gift", t, "hit_low", 2); a("gift", t + .03, "bell_pop", 2); a("gift", t + .1, "squeak", -8, .3)
a("inthis", 0, "transition", -4); a("inthis", w("inthis", 27), "pop_c", 1)
a("watch", 0, "whoosh_short", -4); a("watch", .78, "whoosh_quick", 0); a("watch", .92, "pop", 7); a("watch", .97, "pop_b", 4); a("watch", 1.05, "squeak", -7, .25)
a("pops", w("pops", 33), "pop", 5); a("pops", w("pops", 33) + .04, "bell_pop", -1)
for i in range(9): a("again", .12 + i * .19, P[i % 4], 0)
a("army", 0, "transition", -3); a("army", .05, "bell_pop", 1)
for i in range(12): a("army", .3 + i * .18, P[(i * 3) % 4], -4 if i % 2 else -2)
t = w("popped", 51)
for o, g in [(.35, -1), (.7, -1), (t, 4), (t + .42, 1), (t + .62, 1)]: a("popped", o, P[int(o * 10) % 4], g)
a("attack", 0, "horn", -6, 1.6); a("attack", .05, "hit_low", 2)
for i, o in enumerate([.4, .85, 1.3, 1.75, 2.1]): a("attack", o, P[i % 4], 0)
a("charge", 0, "whoosh_air", -2, .6); a("charge", 1.3, "slip_whoosh", -5); a("charge", 1.42, "pop_soft", 4); a("charge", 1.66, "pop_b", 4)
for i, o in enumerate([.3, .75, 1.25, 1.75, 2.1, 2.5]): a("sound", o, P[i % 4], 1 if i % 2 else -1)
a("joined", 0, "transition", -3); [a("joined", o, P[i], 0) for i, o in enumerate([.3, .7, 1.1])]; a("joined", w("joined", 77), "bell_pop", 2); a("joined", w("joined", 77) + .35, "crowd_cheer", -9, 1.1)
a("night", 0, "transition", -4); [a("night", .3 + .6 * i, "snow_steps", -12, .4) for i in range(6)]; a("night", .1, "pop_soft", 0)
a("squeeze", w("squeeze", 96), "pop", 1); [a("squeeze", .25 + .6 * i, "squeak", -10, .3) for i in range(2)]
a("big", w("big", 99), "pop_b", 1); a("big", w("big", 103), "pop_b", 1); [a("big", .9 + .6 * i, "squeak", -10, .3) for i in range(3)]
a("hands", w("hands", 105), "pop_c", 1); [a("hands", .3 + .5 * i, "squeak", -10, .3) for i in range(2)]
a("yes", 0, "pop", 1); a("yes", w("yes", 108), "pop_c", 1)
a("relax", 0, "whoosh_quick", 1); a("relax", .05, "bell_pop", 1); [a("relax", 1.0 + .9 * i, "squeak", -10, .25) for i in range(2)]
a("honest", w("honest", 120), "pop_c", -2); a("honest", D("honest") - .62, "pop", 8); a("honest", D("honest") - .6, "hit_low", 4); a("honest", D("honest") - .55, "crowd_laugh", -5, .55)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", sorted({x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")}))
