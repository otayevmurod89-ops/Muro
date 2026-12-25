"""usage: python make_sounds.py <info.json>"""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / 30, s["end"] / 30) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
D = lambda s: I[s][1] - I[s][0]
bed("cleaner", "dontmove", "fire", -18); bed("millions", "mistake", "crowd_murmur", -12)
a("deleted", 0, "sneeze", 2); a("deleted", 0, "whoosh_quick", 2); a("deleted", .08, "pop", 3); a("deleted", .14, "pop_b", 2); a("deleted", .9, "splat", -4); a("blank", 0, "whoosh_short", -1); a("blank", .3, "power_down", -5)
a("cleaner", 0, "transition", 0); a("cleaner", .15, "scrub_brush", -5, .9); a("cleaner", .4, "pop_c", 2); a("studio", 0, "whoosh_air", -2); a("studio", .3, "wood_creak", -8); a("florence", 0, "bell_pop", 2); a("florence", .1, "scrub_brush", -7, 1.2)
a("rule", 0, "whoosh_quick", 0); a("rule", .1, "pop_soft", 3); a("donot", 0, "hit", 2); a("donot", .7, "whoosh_short", -3); a("didnt", 0, "whoosh_short", -2); a("didnt", .1, "scrub_brush", -6, .9); a("didnt", .8, "squeak", -8)
a("sneezed", 0, "riser_burst", -7, .85); a("sneezed", .84, "sneeze", 5); a("sneezed", .86, "slip_whoosh", 2); a("sneezed", .88, "hit_low", 1)
a("gone", 0, "whoosh_quick", 0); a("gone", .16, "peel", 2); a("gone", .2, "pop", 3); a("gone", .26, "pop_c", 3); a("screamed", .02, "scream", -5, 1.2); a("screamed", 0, "stomp_heavy", 3)
a("lisa", 0, "whoosh_air", -3); a("lisa", .25, "crowd_gasp", -8); a("smiled", 0, "whoosh_short", -3); a("smiled", .4, "bell_pop", 3); a("dontmove", 0, "whoosh_quick", 1); a("dontmove", .12, "pop_b", 1)
a("funfact", 0, "transition", 1); a("nobrows", 0, "whoosh_short", 0); a("nobrows", .5, "pop", 2); a("nobrows", .6, "pop_c", 2)
a("millions", 0, "whoosh_air", -2)
for k in (.15, .5, .75, 1.0, 1.3): a("millions", k, "camera_shutter", -4)
a("mistake", 0, "whoosh_short", -2); a("mistake", .55, "notify_low", -6); a("marker", 0, "whoosh_quick", -1); a("marker", .4, "click", 4); a("marker", 1.3, "whoosh_short", 0); a("marker", 1.52, "squeak", -2); a("marker", 1.68, "alarm", -5, .52); a("marker", D("marker") - .85, "notify", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if x["type"] != "hit" and not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
