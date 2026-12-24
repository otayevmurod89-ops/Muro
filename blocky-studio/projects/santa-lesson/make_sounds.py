"""usage: python make_sounds.py <info.json>"""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / 30, s["end"] / 30) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
D = lambda s: I[s][1] - I[s][0]
bed("crash", "ears", "wind", -12); bed("fly", "roof", "wind", -4); bed("rain", "chimney", "wind", -13); bed("soot", "loved", "fire", -10); bed("every", "failed", "wind", -13)
a("crash", 0, "sleigh_bells", 0, 1.4); a("london", 0, "sleigh_bells", -5, 1.6); a("ears", 0, "sleigh_bells", -8, .8); a("faster", .8, "sleigh_bells", 0); a("fly", 0, "sleigh_bells", -2, 1.3); a("phew", 0, "sleigh_bells", -6, .7); a("failed", D("failed") - 1.0, "sleigh_bells", -4, 1.0); a("crash", 0, "slip_whoosh", 3); a("crash", 0, "scream", -7, .9); a("crash", .1, "snow_steps", 3, .8); a("crash", .72, "hit_low", 4); a("crash", .74, "wood_snap", 2); a("crash", .8, "metal_crash", -4)
for k in range(4): a("crash", .95 + k * .11, "pop_soft", 2)
a("teacher", 0, "whoosh_quick", 1); a("teacher", .15, "pop_c", 3); a("pupil", 0, "whoosh_short", -2); a("pupil", .4, "teeth_chatter", -4, .7); a("london", 0, "whoosh_air", 0); a("london", .4, "bell_pop", 3)
a("rules", 0, "whoosh_quick", -2); a("rules", .4, "pop", 3); a("rules", .75, "click", 5); a("rules", 1.6, "pop_b", 3); a("rule3", 0, "whoosh_short", -2); a("rule3", .54, "hit", 3); a("ears", 0, "riser_fear", -7, .9); a("ears", .35, "snow_steps", 0, .5)
a("faster", 0, "whoosh_quick", 0); a("faster", .55, "riser_burst", -5, .6); a("faster", .85, "slip_whoosh", 3)
a("fly", 0, "transition", 2); a("fly", .1, "scream", -8, 1.0); a("fly", .75, "slip_whoosh", 4); a("fly", .95, "wood_creak", 0); a("notbuilt", 0, "hit", 3); a("notbuilt", .1, "wood_creak", 1); a("notbuilt", .45, "bell_pop", 1); a("phew", 0, "whoosh_short", -2); a("phew", .15, "pop_soft", 2)
a("roof", 0, "slip_whoosh", 2); a("roof", .52, "explosion", -3); a("roof", .53, "hit_low", 4); a("roof", .56, "wood_snap", 2); a("rain", 0, "crowd_cheer", -4, D("rain"))
for k in range(7): a("rain", .1 + k * .2, ["pop", "pop_b", "pop_c", "pop_soft"][k % 4], 1)
a("chimney", 0, "whoosh_quick", 0); a("chimney", .1, "squeak", -2); a("chimney", .6, "slip_whoosh", 3); a("soot", 0, "stomp_heavy", 4); a("soot", .02, "fizzle", 0); a("soot", .3, "sneeze", 0)
a("loved", 0, "crowd_laugh", -6, D("loved")); a("loved", .05, "bell_pop", 2); a("loved", .05, "fanfare", -10, .8)
for k in range(5): a("every", k * .27, "whoosh_short", 0); a("every", k * .27 + .02, "pop_c", 3)
a("failed", 0, "whoosh_quick", 0); a("failed", .78, "stomp_heavy", 5); a("failed", .8, "hit", 4); a("failed", .95, "power_down", -5); a("failed", D("failed") - .85, "notify", 2)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if x["type"] != "hit" and not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
