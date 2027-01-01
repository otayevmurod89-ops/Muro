"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("hook", "print", "cave_amb", -22); bed("uhoh", "relax", "cave_amb", -22)
a("hook", 0, "whoosh_air", 0, .4); a("hook", .33, "stomp_heavy", 2); a("hook", .33, "hit_low", 3); a("hook", .7, "pop", 3); a("hook", 1.35, "bell_pop", 2)
a("noair", 0, "whoosh_short", 0); a("noair", .3, "click", 2); a("noair", .45, "click", 2); a("noair", .8, "power_down", -3, .7); a("noair", 1.32, "hit_low", 3); a("noair", 1.35, "pop_c", 2)
a("broom", 0, "whoosh_quick", 2); a("broom", .15, "pop", 4); a("broom", .3, "fanfare", -10, .9)
a("rocks", 0, "whoosh_short", 0); a("rocks", .05, "scrub_brush", -1, 1.0); a("rocks", .1, "pop_b", 2)
a("flag", 0, "whoosh_short", 0); a("flag", .05, "scrub_brush", -2, .95); a("flag", .1, "pop_b", 2); a("flag", .3, "sail_flap", -8, .5)
a("print", 0, "whoosh_short", 0); a("print", .1, "scrub_brush", -4, .8); a("print", 1.0, "scrub_brush", 0, .8); a("print", 1.5, "pop_c", 2)
a("houston", 0, "transition", 0); a("houston", .02, "zap", -12, .2); a("houston", .15, "notify", 2)
a("uhoh", 0, "hit_low", 5); a("uhoh", .05, "crowd_gasp", -8, .6); a("uhoh", .2, "riser_fear", -10, .8)
a("fact", 0, "bell_pop", 3); a("fact", 0, "transition", -2); a("allergic", 0, "pop_c", 3); a("allergic", .5, "riser", -9, 1.1)
a("choo", .34, "sneeze", 2, .9); a("choo", .36, "explosion", -11, .7); a("choo", .36, "whoosh_air", 0, .5); a("choo", .38, "hit_low", 3)
a("voices", 0, "transition", -3); [a("voices", .35 + .71 * i, "snow_steps", -8, .5) for i in range(3)]; a("voices", .25, "pop_soft", 2)
a("big", 0, "whoosh_short", -3); a("big", .4, "pop", 2); a("big", .75, "squeak", -6, .3); a("big", 1.5, "pop_b", 3); a("big", 1.85, "squeeze", -5, .4)
a("in", 0, "whoosh_short", -2); a("in", .25, "pop_soft_in", 4); a("in", .5, "pop", 2); a("in", 1.25, "hit_low", 0); a("in", 1.4, "pop_b", 2); a("in", 1.9, "click", 4)
a("relax", 0, "whoosh_quick", 2); a("relax", .05, "bell_pop", 3); a("relax", .48, "click", 4); a("relax", .52, "hair_dryer", -9, max(.8, D("relax") - .6)); a("relax", max(.9, D("relax") - 1.2), "pop_c", 1); a("relax", 1.3, "crowd_laugh", -8, .9)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
