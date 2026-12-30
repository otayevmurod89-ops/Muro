"""usage: python make_sounds.py <info.json>"""
import json, sys, os
FPS = float(os.environ.get('FPS', 24)); here = os.path.dirname(os.path.abspath(__file__)); I = {s["id"]: (s["start"] / FPS, s["end"] / FPS) for s in json.load(open(sys.argv[1]))}; L = []
def a(shot, off, typ, gain=0, dur=None): e = {"t": round(max(0, I[shot][0] + off), 3), "type": typ, "gain": gain}; e.update({"dur": round(dur, 2)} if dur else {}); L.append(e)
D = lambda s: I[s][1] - I[s][0]
def gallop(s, g=-5):
    t = 0
    while t < D(s) - .1:
        for k in (0, .09, .18): a(s, t + k, "stomp_heavy", g - 3 * (k == .09))
        t += .42
a("red", 0, "crowd_murmur", -14, I["rode"][1]); a("red", 0, "whistle_blow", 1); a("red", .05, "whoosh_quick", 0); a("red", .1, "hit_low", 4); a("red", .3, "crowd_gasp", -2)
a("referee", 0, "transition", 0); a("referee", .2, "bell_pop", 1)
for k in range(3): a("referee", .25 + k * .5, "punch", -9)
a("olympia", 0, "fanfare", -4, 2.0); a("olympia", .1, "crowd_cheer", -8, D("olympia")); a("olympia", .15, "pop", 1); gallop("four"); a("four", .35, "pop", 2); a("four", 0, "whoosh_air", -2); gallop("ten", -3); a("ten", .35, "pop_c", 3); a("ten", .4, "crowd_gasp", -5); a("ten", 0, "rumble", -9, D("ten"))
T = .85; gallop("turn", -6); a("turn", 0, "whoosh_quick", 0); a("turn", T - .3, "wood_creak", 0); a("turn", T, "slip_whoosh", 2); a("turn", T, "scream", -7, .6); a("turn", T + .58, "hit_low", 6); a("turn", T + .6, "crowd_gasp", 0)
a("never", 0, "wind", -10, 1.2); a("never", .4, "power_down", 0); a("video", 0, "whoosh_short", -1); a("video", .1, "loading_soft", -6, D("video") - .2); a("video", .3, "camera_shutter", -3)
a("card", 0, "whistle_blow", 2); a("card", .08, "hit_low", 4); a("card", .1, "whoosh_quick", 0); a("card", .25, "crowd_cheer", -6, .9)
a("army", 0, "march", -5, D("army")); a("army", .25, "sword_draw", -1); a("army", .3, "stomp_heavy", 3); a("army", .75, "stomp_heavy", 3); a("won", 0, "fanfare", 0, D("won")); a("won", 0, "crowd_cheer", -3, D("won")); a("won", .15, "pop", 2)
a("fact", 0, "bell_pop", 3); a("crashed", 0, "whoosh_short", -1); a("crashed", .3, "pop_b", 2); a("crashed", 1.25, "bell_pop", 3); a("crashed", .1, "wood_creak", -3)
a("complain", 0, "whoosh_short", -2); a("complain", .5, "crowd_laugh", -8, 1.0); gallop("eleven", -3); a("eleven", 0, "whoosh_air", 0); a("eleven", .6, "pop", 3); a("eleven", .5, "whistle_blow", -8); gallop("me", -3); a("me", 0, "crowd_cheer", -7, D("me")); a("me", .1, "pop_soft", 2)
a("call", 0, "power_down", -8); a("call", .05, "notify", 0); a("call", .1, "pop_soft", 2); a("call", 1.3, "bell_pop", 1); a("rode", 0, "whoosh_short", 0); a("rode", .1, "crowd_cheer", -10, D("rode")); a("rode", .5, "pop", 2); a("rode", D("rode") - 1.25, "crowd_laugh", -7, 1.2); a("rode", D("rode") - 1.25, "notify", 1)
L.sort(key=lambda e: e["t"]); json.dump(L, open(here + "/sounds.json", "w"), indent=1); print(len(L), "sounds", [x["type"] for x in L if not os.path.exists(here + "/../../sfx/" + x["type"] + ".wav")])
