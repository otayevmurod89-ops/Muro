"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
W = json.load(open(here + "/words.json"))["words"]; M = json.load(open(here + "/lang.json"))["map"]; w = lambda s, i: W[M[str(i)]]["t"] - I[s][0]; D = lambda s: I[s][1] - I[s][0]
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("throw", "rush", "hair_dryer", -17); bed("deep", "brush", "hair_dryer", -19); bed("problem", "problem", "hair_dryer", -17); bed("cone", "clean", "whoosh_air", -20); bed("fine", "pushes", "hair_dryer", -19); bed("in", "in", "hair_dryer", -14)
[a("sweep", .2 + .75 * i, "scrub_brush", -4, .6) for i in range(4)]; a("sweep", w("sweep", 7), "whoosh_air", -6, .9); a("sweep", 0, "pop_soft", 0)
a("build", 0, "whoosh_short", -1); a("build", w("build", 12) + .25, "hit_low", 2); a("build", w("build", 12) + .25, "click", 1); a("build", w("build", 20), "slip_whoosh", -3, .7); a("build", w("build", 20) + .7, "click", 4)
a("throw", 0, "whoosh_quick", 0); a("throw", .1, "whoosh_air", -5, 1.8); a("less", 0, "whoosh_short", -3); a("less", w("less", 33), "pop_b", 2); a("less", w("less", 33), "notify_low", 0)
a("rush", 0, "whoosh_short", -2); a("rush", w("rush", 38), "whoosh_air", -3, 2.4); [a("rush", w("rush", 43) + .13 * i, "pop_soft", -8) for i in range(9)]
a("deep", 0, "transition", -4); a("deep", w("deep", 54), "hit_low", 1); a("deep", w("deep", 54), "notify_low", 1)
a("brush", 0, "whoosh_short", -2); a("brush", w("brush", 60), "hit_low", 0); a("brush", w("brush", 60), "scrub_brush", -3, D("brush") - w("brush", 60)); [a("brush", w("brush", 64) + .11 * i, "pop_soft", -6) for i in range(10)]
a("problem", 0, "whoosh_quick", 0); [a("problem", w("problem", 72) + .25 + .17 * i, "rocks_drop", -12, .2) for i in range(8)]; a("problem", w("problem", 76), "metal_crash", -7, .6); a("problem", w("problem", 76), "pop_c", 3)
a("cone", 0, "whoosh_short", 0); a("cone", .3, "hit_low", 1); a("cone", w("cone", 80), "whoosh_air", -6, 1.6); a("cone", w("cone", 85), "bell_pop", 1)
a("thrown", 0, "whoosh_quick", -2); a("thrown", w("thrown", 92), "pop_b", 1); a("thrown", w("thrown", 94), "rocks_drop", -6, 1.1); a("thrown", w("thrown", 97), "pop_c", 2)
a("fine", 0, "transition", -4); a("fine", w("fine", 100), "notify", -1); a("filter", 0, "whoosh_short", -1); a("filter", w("filter", 105), "paper", -4, .5); [a("filter", .6 + .1 * i, "pop_soft", -9) for i in range(9)]; a("filter", w("filter", 107), "pop_b", 2)
a("clean", 0, "whoosh_quick", -1); a("clean", .05, "whoosh_air", -5, 1.4); a("clean", w("clean", 113), "bell_pop", 3)
a("whole", 0, "whoosh_short", 0); a("whole", .28, "hit_low", 2); a("whole", .28, "click", 2); a("whole", .55, "hit_low", 2); a("whole", .55, "click", 4); a("whole", w("whole", 120), "pop_c", 3); a("whole", w("whole", 120), "hit_low", 2)
a("pushes", 0, "whoosh_quick", 0); a("pushes", w("pushes", 122), "whoosh_air", -4, 1.3); a("in", 0, "whoosh_short", 0); [a("in", .3 + .16 * i, "pop_soft", -9) for i in range(14)]; a("in", w("in", 132) + .25, "bell_pop", 4)
json.dump(L, open(here + "/sounds.json", "w"), indent=1); S = os.path.join(here, "../../sfx"); print(len(L), "sounds", sorted({e["type"] for e in L if not os.path.exists(f"{S}/{e['type']}.wav")}))
