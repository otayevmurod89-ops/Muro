"""usage: python make_sounds.py <info.json>"""
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / 30, s["end"] / 30) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
D = lambda s: I[s][1] - I[s][0]
bed("london", "jazz", "wind", -20)
a("cracked", .08, "church_bell", 1, 1.1); a("cracked", .08, "hit_low", 4); a("cracked", .2, "stone_creak", -1, .5); a("cracked", .3, "wood_snap", 0)
a("fix", 0, "transition", 0); a("fix", .05, "clock_tick", 1, .85); a("fix", .3, "metal_creak", -8, .6); a("london", 0, "whoosh_air", -2); a("london", .2, "bell_pop", 2); a("london", .4, "crowd_murmur", -12, 1.2)
a("bell", 0, "whoosh_short", 0); a("bell", .55, "pop_b", 3); a("bell", .2, "fanfare", -11, 1.0); a("boss", 0, "whoosh_quick", 0); a("boss", .85, "pop", 2); a("boss", .5, "click", 2)
a("hammer", 0, "pop_c", 1); a("hammer", .35, "slip_whoosh", -2); a("hammer", 1.12, "whoosh_quick", 2); a("hammer", 1.32, "church_bell", 6, 2.4); a("hammer", 1.32, "hit_low", 6); a("hammer", 1.34, "rumble", -3, 1.0)
a("heard", 0, "whoosh_air", -2); a("heard", .05, "crowd_gasp", -4); a("heard", .3, "scream", -12, .8); a("crack", 0, "whoosh_short", -2); a("crack", .45, "stone_creak", 3, .6); a("crack", .75, "wood_snap", 3); a("crack", 1.0, "wood_snap", 0)
a("gum", 0, "whoosh_quick", -1); a("gum", .15, "mud_squelch", -5); a("gum", D("gum") - .75, "mud_squelch", 3); a("gum", D("gum") - .5, "bell_pop", 2)
a("fact", 0, "bell_pop", 2); a("fact", .1, "whoosh_air", -4); a("real", 0, "whoosh_short", -1); a("real", .2, "pop", 2); a("heavy", 0, "pop_c", 1); a("heavy", .45, "pop_b", 2); a("heavy", .7, "wood_creak", 0); a("today", 0, "transition", -1); a("today", .1, "pop_soft", 1); a("today", .5, "bell_cracked", -5, 1.1); a("today", .8, "camera_shutter", -1)
a("queen", 0, "fanfare", -7, .9); a("queen", 1.28, "bell_cracked", 3, 1.6); a("queen", 1.3, "power_down", 1); a("strange", 0, "whoosh_quick", -2); a("strange", 1.2, "pop_soft", 1)
a("jazz", 0, "whoosh_quick", -2); a("jazz", .95, "click", 4); a("jazz", 1.05, "bell_pop", 3); a("jazz", D("jazz") - .95, "notify", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if x["type"] != "hit" and not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
