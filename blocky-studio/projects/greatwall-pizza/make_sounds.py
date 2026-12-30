"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; W = json.load(open(here + "/words.json"))["words"]; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]; w = lambda s, i: W[i]["t"] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("hook", "run", "wind", -17); bed("fact", "fact", "jungle_birds", -20); bed("guard", "half", "wind", -19)
a("hook", 0, "whoosh_quick", 1); a("hook", .1, "pop", 3); a("hook", .15, "bell_pop", 0); a("hook", 1.0, "whoosh_air", -4)
a("phone", 0, "notify", 3); a("phone", .15, "loading_soft", -8, 1.0); a("phone", 1.1, "pop_b", 3); a("phone", 1.15, "hit_low", 0)
a("china", 0, "transition", 0); a("china", .1, "bell_cracked", -7, 1.2); a("nodoor", 0, "stomp_heavy", -8); a("nodoor", .12, "stomp_heavy", -10); a("nodoor", w("nodoor", 22), "pop", 2); a("nodoor", w("nodoor", 23) + .25, "notify_low", 1); a("nodoor", w("nodoor", 24), "hit_low", 3); a("nodoor", w("nodoor", 24), "whoosh_air", -2)
a("run", 0, "whoosh_quick", 1); a("run", 0, "snow_steps", -6, w("run", 32)); a("run", w("run", 30), "pop", 3); a("run", w("run", 32) - .06, "transition", -2); a("run", w("run", 32) - .02, "notify_low", 3); a("run", w("run", 32) + .1, "stone_scrape", -10, .6)
a("beard", 0, "whoosh_short", 1); a("beard", w("beard", 38) - .35, "squeeze", -2, .4); a("beard", w("beard", 38), "pop_b", 3); a("beard", w("beard", 38) + .05, "crowd_gasp", -6)
a("fact", 0, "bell_pop", 3); a("fact", 0, "transition", -3); a("fact", 1.45, "mud_squelch", -3); a("fact", 1.5, "stone_scrape", -8, .4); a("fact", w("fact", 47), "pop_c", 3)
a("cheese", 0, "whoosh_short", 0); a("cheese", .48, "splat", 3); a("cheese", .5, "hit_low", -1); a("cheese", .8, "drip", -4); a("cheese", w("cheese", 59), "fanfare", -6, .9); a("cheese", w("cheese", 59), "pop", 3)
a("guard", 0, "transition", -2); a("guard", .15, "pop", 2); a("guard", .3, "growl", -8, .7); a("guard", .7, "whoosh_short", -3); a("guard", 1.4, "bell_pop", 2)
a("twelve", 0, "wood_creak", -8, .4); a("twelve", w("twelve", 70) - .1, "whoosh_quick", 1); a("twelve", w("twelve", 70), "hit_low", 2); a("cold", 0, "whoosh_short", 0); a("cold", .05, "teeth_chatter", -5, 1.0); a("cold", w("cold", 75), "pop", 2); a("six", 0, "whoosh_short", 0); a("six", w("six", 80) - .06, "hit_low", 3); a("six", w("six", 80), "notify_low", 2); a("six", w("six", 80) + .1, "crowd_gasp", -7)
a("nobody", 0, "whoosh_short", 0); a("nobody", w("nobody", 82), "pop", 2); a("nobody", w("nobody", 84) + .55, "clock_tick", -2, .5)
a("half", 0, "whoosh_quick", 1); a("half", .3, "paper", -2, .4); a("half", .55, "pop_b", 2); a("half", max(.9, D("half") - .95), "bell_pop", 1); a("half", max(.9, D("half") - .9), "crowd_laugh", -8, .9)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
