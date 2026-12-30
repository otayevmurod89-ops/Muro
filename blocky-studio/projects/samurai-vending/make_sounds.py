"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def bed(s0, s1, typ, gain): a(s0, 0, typ, gain, I[s1][1] - I[s0][0])
bed("hook", "won", "jungle_birds", -20); bed("open", "another", "jungle_birds", -20); bed("duel", "duel", "wind", -8); bed("fact", "holy", "fire", -20)
a("hook", 0, "whoosh_quick", 1); a("hook", .05, "sword_draw", 0); a("hook", .1, "pop", 3); a("hook", .9, "bell_pop", 0); a("insert", 0, "notify", 3); a("insert", .3, "click", -2); a("insert", .75, "click", -2)
a("who", 0, "whoosh_short", 1); a("who", .05, "hit_low", 2); a("who", .3, "whoosh_short", -5); a("who", .6, "whoosh_short", -6); a("who", .1, "sword_draw", -4)
a("japan", 0, "transition", 0); a("japan", .15, "bell_cracked", -6, 1.3); a("japan", .15, "pop_c", 1); a("bow", 0, "whoosh_short", -3); a("bow", .3, "pop", 1); a("bow", .15, "wood_creak", -10, .5); a("rude", .2, "clock_tick", 0, .6); a("rude", .8, "notify_low", 3)
a("duel", 0, "whoosh_air", 1); a("duel", .3, "sword_draw", 2); a("duel", .2, "riser_fear", -6, D("duel") - .2); a("duel", max(.3, D("duel") - .65), "hit_low", 3)
a("strike", .22, "whoosh_quick", 4); a("strike", .34, "sword_clash", 4); a("strike", .34, "metal_crash", -3); a("strike", .4, "zap", -6, .4); a("strike", .72, "metal_creak", -8, .3); a("strike", 1.1, "pop_b", 2); a("strike", 1.12, "hit_low", -2)
a("won", 0, "whoosh_quick", 0); a("won", .1, "fanfare", -5, D("won") - .1); a("won", .35, "pop", 3); a("won", .2, "crowd_cheer", -12, .9)
a("fact", 0, "bell_pop", 3); a("fact", 0, "transition", -2); a("fact", 1.95, "pop_c", 3); a("holy", .05, "pop", 2); a("holy", .55, "money", 1); a("holy", .8, "pour", 0, 1.5); a("holy", 1.5, "bell_pop", 2)
a("open", 0, "whoosh_short", -3); a("open", .9, "hiss", 1, .3); a("open", .92, "click", 4); a("attack", 0, "hose_spray", 0, D("attack")); a("attack", 0, "fizzle", 0, D("attack")); a("attack", 0, "splash", 0); a("attack", .1, "crowd_gasp", -6); a("attack", .15, "pop", 2)
a("another", 0, "notify", 1); a("another", .1, "slurp", 0, .6); a("another", .7, "pop", 3); a("another", .8, "bell_pop", 1)
a("door", 0, "transition", -2); a("door", .1, "wood_creak", -4, .8); a("door", 1.65, "hit_low", 0); a("door", 1.65, "wood_creak", -3, .5); a("door", 2.05, "hit_low", 1); a("door", 2.8, "hit_low", 2); a("door", 2.85, "wood_snap", -8); a("door", 2.9, "crowd_gasp", -6)
a("coin", 0, "whoosh_quick", 1); a("coin", .05, "squeak", -4, .5); a("coin", .65, "notify_low", 3); a("coin", .8, "pop", 1); a("coin", max(.9, D("coin") - 1.2), "bell_pop", 1); a("coin", max(.9, D("coin") - 1.1), "crowd_laugh", -9, 1.1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
