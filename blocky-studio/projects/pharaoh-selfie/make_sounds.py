"""usage: python make_sounds.py <info.json>"""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / 30, s["end"] / 30) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
D = lambda s: I[s][1] - I[s][0]
bed("sell", "notnose", "wind", -18)
a("broke", 0, "slip_whoosh", 0); a("broke", .1, "hit_low", 4); a("broke", .1, "rocks_drop", 0); a("broke", .12, "scream", -9, 1.0); a("broke", 1.0, "stomp_heavy", 1)
a("sell", 0, "transition", 0); a("sell", .5, "pop", 1); a("egypt", 0, "whoosh_air", -2); a("egypt", .25, "bell_pop", 2); a("egypt", 1.1, "pop_soft", 0)
a("portrait", 0, "whoosh_short", -1)
for k in range(4): a("portrait", .15 + k * .42, "click", 4)
a("portrait", .1, "clock_tick", -6, 1.6)
a("second", 0, "whoosh_quick", 0); a("second", .05, "pop_b", 2); a("second", .58, "camera_shutter", 3); a("loved", 0, "pop_c", 1); a("loved", .1, "fanfare", -10, .8)
a("camel", 0, "whoosh_quick", 0); a("camel", .48, "camera_shutter", 3); a("mummy", 0, "whoosh_quick", 0); a("mummy", .56, "camera_shutter", 3)
a("nofit", 0, "whoosh_short", 0); a("nofit", .75, "power_down", -4); a("longer", 0, "pop", 1); a("longer", .5, "slip_whoosh", 0); a("longer", .5, "riser", -8, .8)
a("turned", 0, "whoosh_air", -1); a("turned", .35, "slip_whoosh", 1); a("turned", .6, "hit_low", 5); a("turned", .6, "rocks_drop", 2); a("turned", .62, "rumble", -3, 1.0); a("turned", 1.35, "stomp_heavy", 3)
a("fact", 0, "bell_pop", 2); a("chisel", 0, "whoosh_short", -2)
for k in range(6): a("chisel", .33 + k * .42, "click", 5)
a("furious", 0, "hit_low", 1); a("furious", .4, "stone_creak", -6, .5); a("notnose", 0, "whoosh_quick", -1); a("notnose", .5, "pop_soft", 1)
a("blinked", 0, "camera_shutter", 4); a("blinked", .3, "whoosh_short", -2); a("blinked", .75, "bell_pop", 3); a("blinked", D("blinked") - .95, "notify", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if x["type"] != "hit" and not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
