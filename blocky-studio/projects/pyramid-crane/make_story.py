"""Writes story.json for 'I DROPPED A CRANE ON THE PYRAMIDS...'. Shots in order, each with the word index it starts on.
usage: python projects/pyramid-crane/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

# ---------------------------------------------------------------- scenes
SITE = dict(set="egyptSite", look="DESERT_DAY", shadow={"focus": [4, 0, -8], "extent": 46})
SCENES = {
    "lot":     dict(SITE, setParams={"empty": True}),                                     # a modern building lot (the opening)
    "egypt":   dict(SITE, setParams={"built": 0.55}),                                     # morning: the pyramid half built
    "day":     dict(SITE, setParams={"built": 0.8}, lookOverrides={"lights": {"hemi": {"sky": "#c8d4ee", "ground": "#d8a870", "intensity": 1.05}, "key": {"color": "#ffe2b0", "intensity": 3.3, "from": [0.62, 0.5, -0.3], "shadow": True, "softness": 2.5}}}),
    "sunset":  dict(SITE, look="DESERT_SUNSET", setParams={"built": 0.97, "time": "sunset"}),
    "capped":  dict(SITE, look="DESERT_SUNSET", setParams={"built": 0.97, "time": "sunset", "capstone": True}),
    "today":   dict(SITE, setParams={"built": 0.97, "capstone": True, "ramp": False, "houses": False, "blocks": 0}),  # the present: the finished pyramid
}

# ---------------------------------------------------------------- helpers
def A(ch, x, z, yaw=0, face="neutralTalk", faces=(), clips=(), **kw):
    a = {"character": ch, "pos": [x, z], **({} if yaw is None else {"yaw": yaw}), "faces": [{"f": 0, "v": face}] + [{"word": w, "v": v} for w, v in faces]}
    if clips: a["clips"] = [({"clip": c, "word": w} if isinstance(w, int) and w >= 0 else {"clip": c, "at": -w - 1000}) for c, w in clips]
    a.update(kw); return a
TALKERS = {"neutralTalk", "bigHappy", "smug", "angryTalk", "dotSmile", "worried", "deadpan", "happyArcs", "angryFrown", "nervous", "laugh", "eyesClosedTalk"}
PAIR = {"neutralTalk": "eyesClosedTalk", "bigHappy": "laugh", "laugh": "bigHappy", "worried": "nervous", "nervous": "worried", "blank": "worried", "deadpan": "blank", "smug": "happyArcs",
        "dotSmile": "happyArcs", "happyArcs": "dotSmile", "angryFrown": "angryTalk", "angryTalk": "angryFrown", "hollowShock": "blank", "scream": "hollowShock", "grittedAngry": "angryTalk", "disgust": "deadpan"}
HELD = lambda clip: (clip, -990)
P = 0.32

def cam(target, frm, push=0.2, whip=None, out=None, shake=None, fov=47, rise=0, roll=None, to=None):
    t = list(target); p0 = list(frm)
    near = math.dist(p0, t) < 9.5
    p1 = list(to) if to else [p0[i] + (t[i] - p0[i]) * (min(push, 0.06) if near else push * 1.3) for i in range(3)]; p1[1] += rise
    if not to: p1[0] += 0.9 * (1 if p0[0] >= t[0] else -1) * (-1 if len(shots) % 2 else 1)
    keys = []
    if whip: keys += [{"f": -1, "pos": p0, "target": [t[0] + whip, t[1], t[2]]}, {"f": 4, "pos": p0, "target": t, "ease": "easeOutCubic"}]
    else: keys += [{"u": 0, "pos": p0, "target": t}]
    if out: keys += [{"u": 0.9, "pos": p1, "target": t, "ease": "linear"}, {"u": 1.07, "pos": p1, "target": [t[0] + out, t[1], t[2]], "ease": "easeInQuart"}]
    else: keys += [{"u": 1, "pos": p1, "target": t, "ease": "linear"}]
    c = {"fov": fov, "keys": keys}
    if shake: c["shake"] = shake
    if roll: c["roll"] = roll
    return c
def close(x, z, side=1.6, dist=8.0, h=4.8, ty=4.7, k=1.0, y=0, **kw): return cam([x, ty * k + y, z], [x + side * k, h * k + y, z + dist * k], **kw)
def med(x, z, side=3.0, dist=11.5, h=4.4, ty=3.9, k=1.0, **kw): return cam([x, ty * k, z], [x + side * k, h * k, z + dist * k], **kw)
def low(x, z, side=2.5, dist=10.5, k=1.0, **kw): return cam([x, 5.7 * k, z], [x + side * k, 2.4, z + dist * k], **kw)
def track(target, frm, delta, shake=None, fov=47):
    c = {"fov": fov, "keys": [{"u": 0, "pos": list(frm), "target": list(target)}, {"u": 1, "pos": [frm[i] + delta[i] for i in range(3)], "target": [target[i] + delta[i] for i in range(3)], "ease": "linear"}]}
    if shake: c["shake"] = shake
    return c
def move(target, frm, to, fov=47, ease="easeOutQuad", target2=None, shake=None):
    c = {"fov": fov, "keys": [{"u": 0, "pos": list(frm), "target": list(target)}, {"u": 1, "pos": list(to), "target": list(target2 or target), "ease": ease}]}
    if shake: c["shake"] = shake
    return c
IMPACT = lambda f=0: [{"f0": f, "f1": f + 10, "ampDeg": [0.6, 0.6], "mode": "alt", "decay": 0.75}]
RUMBLE = lambda f=0, n=50: [{"f0": f, "f1": f + n, "ampDeg": [0.05, 0.6], "mode": "alt", "bursts": 2}]
TREMBLE = lambda f=0, n=25: [{"f0": f, "f1": f + n, "ampDeg": [0.3, 0.4], "mode": "random"}]
CUE = [0]
L = lambda w: fr(w) - fr(CUE[0])
def at(cue): CUE[0] = cue; return cue
E = lambda t, w=None, **k: {"type": t, **({"word": w} if w is not None else {"at": 0}), **k}
PH, BS = 1.2, 1.1   # the Pharaoh's and the boss's sizes

def crowd(area, n, facing=0, cheer=0.0, seed=1, **kw): return {"palette": "egypt", "count": n, "area": list(area), "facing": facing, "cheer": cheer, "seed": seed, **kw}
def WORKERS(seed=1, mood="calm", cheer=0.0, area=(-30, -26, 30, -10), n=36, facing=0, **kw):
    """a crowd of workers, split around the crane's footprint (x -8..5, z -32..-10) so nobody stands inside it"""
    x0, z0, x1, z1 = area
    if z1 < -32 or z0 > -10 or x1 < -8 or x0 > 5: return [crowd(area, n, facing, cheer, seed, mood=mood, **kw)]
    out, parts = [], [(x0, min(x1, -8)), (max(x0, 5), x1)]
    tot = sum(max(0, b - a) for a, b in parts) or 1
    for k, (a, b) in enumerate(parts):
        if b - a > 2: out.append(crowd([a, z0, b, z1], max(4, round(n * (b - a) / tot)), facing, cheer, seed + 50 * k, mood=mood, **kw))
    return out
def props(*items): return {"type": "props", "items": [dict(i) for i in items]}
def dust(x, y, z, n=18, color="#d8b888", spread=8, size=5): return {"type": "steam", "pos": [x, y, z], "count": n, "spread": spread, "rise": 4, "size": size, "period": 40, "color": color, "opacity": 0.6}
def drip(x, z, h=7): return {"type": "rain", "count": 60, "box": [2.6, h, 1.6], "centre": [x, h / 2, z], "length": 0.25, "width": 0.05, "color": "#cfe8ff", "opacity": 0.7}
CONES = props(*[dict(shape="cyl", pos=[x, 0.6, z], size=[0.05, 1.2, 0.45], color="#ff6a1a") for x, z in [(-6, 4), (-3, 6), (14, 3), (17, 6), (-8, -6)]],
              *[dict(shape="box", pos=[x, 1.1, -16], size=[3.8, 2.2, 0.12], color="#e8e2d4") for x in range(-20, 24, 4)])

# ---------------------------------------------------------------- the crane and where its parts are in the world
CX, CZ, CYAW = -1.6, -22, 180        # the crane stands at the pyramid's foot, cab and boom toward it (-Z); the boom head is over x = 0
BL, BOOM = 56, 68
def rot(x, z, deg):
    a = math.radians(deg); return x * math.cos(a) + z * math.sin(a), -x * math.sin(a) + z * math.cos(a)
def cpt(local, slew=0, yaw=CYAW, at=(CX, CZ), fall=0):
    """a point on the crane's upper works (upper-local x, y, z) in the world; fall = the crane's tip angle"""
    x, z = rot(local[0], local[2], slew); y = 3.0 + local[1]
    t = math.radians(fall); y, z = y * math.cos(t) - (z - 8) * math.sin(t), y * math.sin(t) + (z - 8) * math.cos(t) + 8
    x, z = rot(x, z, yaw); return [at[0] + x, y, at[1] + z]
def tip(boom=BOOM, slew=0, yaw=CYAW, at=(CX, CZ), fall=0):
    b = math.radians(boom); y = 2.4 + (BL + 1.2) * math.sin(b) - 1.1 * math.cos(b); z = 3.6 + (BL + 1.2) * math.cos(b) + 1.1 * math.sin(b)
    return cpt([-1.6, y, z], slew, yaw, at, fall)
def hookpt(cable=14, **kw): t = tip(**kw); return [t[0], t[1] - cable, t[2]]
CAB = lambda slew=0, yaw=CYAW, at=(CX, CZ): cpt([2.15, 1.0, 3.0], slew, yaw, at)          # cab floor centre
def IN_CAB(face="nervous", faces=(), clips=(), slew=0, yaw=CYAW, at=(CX, CZ), **kw):        # the driver standing at the controls
    c = CAB(slew, yaw, at); return A("me", c[0], c[2], yaw + slew, face, faces, clips, rise=[{"f": 0, "v": c[1] + 0.4}], contactShadow=0, **kw)
def CAB_CAM(slew=0, yaw=CYAW, at=(CX, CZ), dist=5.5, side=1.2, up=-0.4, push=0.04, aim=-0.8, **kw):  # looking in through the windscreen, from a little below so the roof bar clears the head
    c = CAB(slew, yaw, at); fx, fz = rot(0, 1, yaw + slew); sx, sz = rot(1, 0, yaw + slew)
    face = [c[0], c[1] + 0.4 + 4.6, c[2]]
    kw.setdefault("fov", 36)
    return cam([face[0], face[1] + aim, face[2]], [face[0] + fx * dist + sx * side, face[1] + up, face[2] + fz * dist + sz * side], push=push, **kw)
def CR(**k): return {"type": "crane", "pos": [CX, 0, CZ], "yaw": CYAW, "beacon": True, "boom": [{"f": 0, "v": BOOM}], "boomLength": BL, **k}

def S(id, cue, scene, actors, camera, vfx=(), crowds=(), sound=None, sfx=(), **over):
    for i, a in enumerate(actors):
        if a.get('talk') is False: del a['talk']
        elif 'talk' not in a and i == 0 and a['character'] == 'me' and a['faces'][0]['v'] in TALKERS: a['talk'] = True
    s = {"id": f"{len(shots) + 1:02d}_{id}", "cue": cue, **json.loads(json.dumps(SCENES[scene])), "actors": actors, "camera": camera}
    if vfx: s["vfx"] = list(vfx)
    if crowds: s["crowds"] = list(crowds)
    if sound: s["sound"] = sound
    for k, v in over.items():
        if isinstance(v, dict) and isinstance(s.get(k), dict): s[k] = {**s[k], **v}
        else: s[k] = v
    out = [x for x in sfx if os.path.exists(os.path.join(HERE, "..", "..", "sfx", x["type"] + ".wav"))]
    if out: s["sfx"] = out
    shots.append(s)

# ================================================================ 1. the wrong button (0-33)
LOT = dict(at=(2, -4), yaw=200)
S("button", at(0), "lot", [IN_CAB("nervous", faces=[(3, "hollowShock")], clips=[("reachForward", 2)], **LOT)], CAB_CAM(**LOT, dist=6.2, side=-1.5),
  vfx=[CR(pos=[2, 0, -4], yaw=200, fuel=False), CONES], sfx=[E("pop_soft_in"), E("click", 3)])
S("firstday", at(5), "lot", [], move([2, 12, -6], [26, 4, 26], [20, 6, 20], fov=50), vfx=[CR(pos=[2, 0, -4], yaw=200, slew=[{"f": 0, "v": 0}, {"f": 40, "v": 25}]), CONES],
  sfx=[E("whoosh_air")])
S("driver", at(9), "lot", [A("me", 5, 8, 20, "bigHappy", faces=[(12, "nervous")])], low(5, 8, side=-3, dist=11, push=0.12), vfx=[CR(pos=[2, 0, -4], yaw=200), CONES], sfx=[E("pop_b", 11)])
S("fell", at(13), "lot", [], cam([2, 20, -4], [12, 8, 34], push=0.05, shake=RUMBLE(0, 60), roll=14, fov=55),
  vfx=[CR(pos=[2, 0, -4], yaw=200, slew=[{"f": 0, "v": 0}, {"f": 60, "v": 400}], height=[{"f": 0, "v": 0}, {"f": 60, "v": 30}]), dust(2, 1, -4, 30, "#ffffff", 16, 10), CONES],
  sound="whoosh", sfx=[E("riser_burst"), E("metal_creak", 14, gain=-6), E("transition", 16)])
S("crashed", at(20), "egypt", [], cam([CX, 8, CZ], [CX + 22, 6, CZ + 26], push=0.1, shake=IMPACT(L(21) + 6)),
  vfx=[CR(height=[{"f": 0, "v": 40}, {"f": L(21) + 6, "v": 0}], slew=[{"f": 0, "v": 60}, {"f": L(21) + 6, "v": 0}]), dust(CX, 1, CZ, 30, "#d8b888", 18, 9)],
  crowds=WORKERS(2, "stunned", area=(-30, -20, -9, -6), n=24), sound="hit", sfx=[E("metal_crash", 21), E("hit_low", 21), E("rocks_drop", 22, gain=-6)])
S("egypt", at(24), "egypt", [], move([0, 16, -50], [-30, 10, 40], [-22, 14, 26], fov=46), vfx=[CR()], crowds=WORKERS(3, "calm", area=(-26, -28, 26, -14), n=60), sfx=[E("whoosh_air")])
S("thousand", at(26), "egypt", [], track([-6, 4, -18], [6, 4.5, -4], [-8, 0, 0]),
  crowds=[crowd([-20, -24, 8, -12], 50, 270, 0, 4, mood="calm", walk=1.0, walkDir=270)], sfx=[E("crowd_murmur", dur="shot", gain=-8), E("stone_scrape", 28, gain=-8)])
S("building", at(31), "egypt", [], move([0, 12, -60], [60, 60, 50], [48, 52, 36], fov=44), vfx=[CR()], crowds=WORKERS(5, area=(-30, -30, 30, -14), n=70), sound="whoosh")

# ================================================================ 2. the hook and the boss (34-59)
S("naturally", at(34), "egypt", [IN_CAB("deadpan", faces=[(36, "hollowShock")])], CAB_CAM(), vfx=[CR()], sfx=[E("pop_soft_in")])
S("panicked", at(36), "egypt", [IN_CAB("scream", clips=[("grabHead", 36)])], CAB_CAM(dist=4.6, side=1.6, shake=TREMBLE(0, 20)), vfx=[CR()], sfx=[E("scream", 37, gain=-6)])
YARD = -150   # the slew that swings the boom head over the open yard, right of the crane
S("lever", at(38), "egypt", [IN_CAB("scream", faces=[(40, "hollowShock")], clips=[("reachForward", 39)])], CAB_CAM(dist=7, side=-3.4, up=-0.6),
  vfx=[CR(slew=[{"f": 0, "v": 0}, {"f": L(41), "v": -60}])], sfx=[E("click", 40), E("metal_creak", 41, gain=-4), E("engine_idle", dur="shot", gain=-14)])
GRAB, SWEEP = 54.0, 50.5   # cable lengths: the hook at the boss's waist, and the hook sweeping in just above heads
BOSS_AT = hookpt(cable=GRAB, slew=YARD); BX, BZ = BOSS_AT[0], BOSS_AT[2]
S("hook", at(42), "egypt", [A("boss", BX + 1, BZ + 1, 30, "smug", faces=[(45, "hollowShock")])],
  cam([BX, 5, BZ], [BX + 14, 4, BZ + 12], push=0.25),
  vfx=[CR(slew=[{"f": 0, "v": -100}, {"f": L(45), "v": YARD}], cable=[{"f": 0, "v": SWEEP}], swing=[{"f": 0, "v": 5}])], crowds=WORKERS(6, "calm", area=(BX - 14, BZ - 10, BX - 4, BZ + 2), n=16),
  sound="whoosh", sfx=[E("whoosh_quick", 44), E("chain_rattle", 45, gain=-4)])
S("skirt", at(46), "egypt", [A("boss", 0, 0, 30, "hollowShock", faces=[(49, "scream")], hang=0)],
  cam([BX, 3.4, BZ], [BX + 4.5, 3.6, BZ + 8], push=0.05, shake=IMPACT(L(47))),
  vfx=[CR(slew=[{"f": 0, "v": YARD}], cable=[{"f": 0, "v": GRAB}])], sfx=[E("chain_rattle", 47, gain=-6), E("slap", 47), E("pop_c", 50)])
UP = hookpt(cable=26, slew=YARD)
S("lifted", at(51), "egypt", [A("boss", 0, 0, 30, "scream", hang=0)], move([BX, 6, BZ], [BX + 3, 1.2, BZ + 9], [BX + 3, 2, BZ + 9], fov=58, target2=[UP[0], UP[1] - 3, UP[2]], ease="easeInOutQuad"),
  vfx=[CR(slew=[{"f": 0, "v": YARD}], cable=[{"f": 0, "v": GRAB}, {"f": L(55), "v": 26}], swing=[{"f": 0, "v": 0}, {"f": L(55), "v": 3}])], sfx=[E("chain_rattle", 52, gain=-6), E("whoosh_air", 53), E("scream", 53, gain=-6)])
S("sky", at(55), "egypt", [A("boss", 0, 0, 30, "scream", hang=0)], move([UP[0], UP[1] - 8, UP[2]], [UP[0] - 26, 4, UP[2] + 40], [UP[0] - 20, 5, UP[2] + 34], fov=50),
  vfx=[CR(slew=[{"f": 0, "v": YARD}], cable=[{"f": 0, "v": 26}], swing=[{"f": 0, "v": 4}])], crowds=WORKERS(7, "stunned", area=(BX - 8, BZ - 4, BX + 12, BZ + 10), n=30), sfx=[E("crowd_gasp", 56)])
# ================================================================ 3. the Pharaoh (60-84)
HERALD = lambda x, z, yaw, seed: A("worker", x, z, yaw, "bigHappy", prop="trumpet", clips=[HELD("reachForward")], blink=False)
S("suddenly", at(60), "egypt", [A("worker2", 2, 4, 160, "hollowShock", look=[0.03, 0])], close(2, 4, side=1.5, dist=-7.5), crowds=WORKERS(8, "stunned", area=(-10, -14, 14, -4), n=20, facing=180),
  sound="whoosh", sfx=[E("whoosh_short")])
S("trumpets", at(61), "egypt", [HERALD(-2.2, 18, 200, 1), HERALD(2.2, 18, 160, 2)], low(0, 18, side=3, dist=-10, push=0.1), sfx=[E("horn", 61)])
PAL = [{"word": 63, "pos": [0, 36]}, {"word": 70, "pos": [0, 22]}]
def BEARERS(path):
    out = []
    for i, (dx, dz) in enumerate([(-2.6, 4.6), (2.6, 4.6), (-2.6, -4.6), (2.6, -4.6)]):
        out.append(A("worker" if i % 2 == 0 else "worker2", dx, path[0]["pos"][1] + dz, 180, "bigHappy" if i < 2 else "nervous", clips=[("walk", 0)],
                     path=[{"word": k["word"], "pos": [k["pos"][0] + dx, k["pos"][1] + dz]} for k in path]))
    return out
S("arrived", at(63), "egypt", [A("pharaoh", 0, 36, 180, "smug", clips=[HELD("sitLanded")], rise=[{"f": 0, "v": 4.9}], path=PAL)] + BEARERS(PAL),
  move([0, 6, 24], [15, 15, 2], [11, 15, 0], fov=46), vfx=[{"type": "palanquin", "pos": [0, 0, 36], "yaw": 180, "path": [{"f": L(k["word"]), "pos": k["pos"]} for k in PAL]}],
  crowds=[crowd([-14, 6, -6, 30], 20, 90, 0.4, 9, mood="cheer"), crowd([6, 6, 14, 30], 20, 270, 0.4, 10, mood="cheer")], sfx=[E("horn"), E("crowd_cheer", dur="shot", gain=-8)])
S("golden", at(67), "egypt", [A("pharaoh", 0, 24, 180, "smug", faces=[(69, "happyArcs")], clips=[HELD("sitLanded")], rise=[{"f": 0, "v": 4.9}])],
  cam([0, 9.8, 24], [-3.5, 9.5, 15], push=0.06), vfx=[{"type": "palanquin", "pos": [0, 0, 24], "yaw": 180}], sfx=[E("bell_pop", 69)])
S("ironbird", at(71), "egypt", [A("pharaoh", 2, 6, 200, "angryTalk", faces=[(73, "smug")], talk=[71, 72])], low(2, 6, side=3, dist=-11, k=PH, push=0.1),
  vfx=[CR()], sfx=[E("pop_b", 71)])
S("hesaid", at(73), "egypt", [IN_CAB("worried", talk=False)], CAB_CAM(dist=6, side=-1), vfx=[CR()], sfx=[E("pop_soft", 74)])
S("sunset", at(75), "egypt", [A("pharaoh", 2, 6, 200, "angryTalk", faces=[(79, "grittedAngry")], talk=[75, 79])],
  close(2, 6, side=1.8, dist=-8, k=PH, push=0.06, shake=TREMBLE(L(78), 12)), sfx=[E("stomp_heavy", 78)])
S("crocodiles", at(80), "egypt", [], cam([44, 1.0, -2], [40, 2.2, 6], push=0.2, shake=IMPACT(L(82))),
  vfx=[{"type": "crocodile", "pos": [44, -0.75, -2], "yaw": -110, "states": [{"f": 0, "v": "lurk"}, {"f": L(82), "v": "snap"}]},
       {"type": "crocodile", "pos": [52, -0.75, -9], "yaw": -80, "states": [{"f": 0, "v": "lurk"}, {"f": L(83), "v": "snap"}]}], sound="hit", sfx=[E("hiss", 81), E("slap", 82)])

# ================================================================ 4. three problems (85-104)
S("three", at(85), "egypt", [IN_CAB("deadpan", faces=[(86, "worried")], clips=[("handUpQuick", 85)])], CAB_CAM(dist=5, side=1.4), vfx=[CR()], sfx=[E("pop_c", 85), E("pop_c", 86)])
TIP = tip()
S("scared", at(87), "egypt", [IN_CAB("hollowShock", faces=[(88, "scream")], look=[0, 0.5], clips=[("grabHead", 88)])], CAB_CAM(dist=4.4, side=-1.8, shake=TREMBLE(0, 16)), vfx=[CR()], sfx=[E("pop_c", 88)])
S("heights", at(90), "egypt", [], move(CAB(), [TIP[0] + 1.5, TIP[1] + 1.5, TIP[2] + 2], [TIP[0] + 1.2, TIP[1] - 3, TIP[2] + 1], fov=50, shake=TREMBLE(0, 16)),
  vfx=[CR()], crowds=WORKERS(11, "calm", area=(-30, -12, 24, 8), n=46), sound="whoosh", sfx=[E("riser_fear", gain=-4), E("wind", dur="shot", gain=-14)])
S("videogame", at(91), "egypt", [IN_CAB("smug", faces=[(97, "happyArcs")], clips=[("reachForward", 92)])], CAB_CAM(dist=6.5, side=-2), vfx=[CR(slew=[{"f": 0, "v": 0}, {"f": 30, "v": 6}, {"f": 50, "v": -6}])],
  sfx=[E("pop_b", 93), E("loading_anim", 97, gain=-6)])
DASH = CAB(); DF = rot(0, 1, CYAW)
S("fuel", at(99), "egypt", [], cam([DASH[0] + DF[0] * 1.7, DASH[1] + 1.3, DASH[2] + DF[1] * 1.7], [DASH[0] + DF[0] * 4.2 + 0.4, DASH[1] + 2.6, DASH[2] + DF[1] * 4.2], push=0.03, fov=30),
  vfx=[CR(fuel=True)], sfx=[E("bell_pop", 101), E("bell_pop", 103), E("bell_pop", 105)])

# ================================================================ 5. blocks (105-137)
S("first", at(105), "egypt", [], move([CX + 14, 30, CZ + 14], [CX + 46, 8, CZ + 40], [CX + 40, 10, CZ + 34], fov=50),
  vfx=[CR(load="block", slew=[{"f": 0, "v": -60}, {"f": L(108), "v": -110}], cable=[{"f": 0, "v": 30}], swing=[{"f": 0, "v": 6}])], sfx=[E("engine_idle", dur="shot", gain=-12), E("chain_rattle", 106, gain=-6), E("whoosh_air", 107)])
S("splashed", at(108), "egypt", [A("pharaoh", 34, 0, 90, "smug", faces=[(110, "hollowShock")])], cam([39, 3, -2], [28, 5, 14], push=0.1, shake=IMPACT(L(108) + 4)),
  vfx=[{"type": "splash", "pos": [42, -0.75, -2], "f0": L(108) + 2, "size": 1.2}], sound="hit", sfx=[E("splash", 108)])
S("soaked", at(113), "egypt", [A("pharaoh", 34, 0, 90, "blank", faces=[(115, "grittedAngry")])], close(34, 0, side=6, dist=3.5, k=PH, push=0.06),
  vfx=[drip(34, 0, 8.5)], sfx=[E("drip", dur="shot", gain=-6), E("pop_soft", 115)])
S("second", at(116), "egypt", [IN_CAB("nervous", faces=[(118, "hollowShock")], slew=-20)], CAB_CAM(slew=-20, dist=6, side=1.6), vfx=[CR(load="block", slew=[{"f": 0, "v": -20}])], sfx=[E("pop_c", 117)])
S("camel", at(119), "egypt", [], cam([-12, 7, 4], [6, 8, 24], push=0.15, shake=IMPACT(L(119) + 3)),
  vfx=[{"type": "camel", "pos": [-12, 0, 4], "yaw": 30, "states": [{"f": 0, "v": "stand"}, {"f": L(119) + 3, "v": "startled"}]},
       props(dict(shape="box", pos=[-12, 9.2, 3.8], size=[3.2, 1.8, 2.2], color="#e6d2a8", rotY=15)), dust(-12, 9, 4, 14, "#e8d8b8", 6, 4)],
  sound="hit", sfx=[E("hit_low", 119), E("goat", 120, gain=-8)])
S("fine", at(123), "egypt", [], cam([-11, 4, 4], [2, 5, 15], push=0.06),
  vfx=[{"type": "camel", "pos": [-12, 0, 4], "yaw": 30, "state": "chew"}, props(dict(shape="box", pos=[-7.5, 0.9, 7], size=[3.2, 1.8, 2.2], color="#e6d2a8", rotY=40))], sfx=[E("chew", 124, gain=-4), E("pop_soft", 126)])
S("closedeyes", at(127), "egypt", [IN_CAB("eyesClosedTalk", faces=[(131, "eyesClosedTalk")])], CAB_CAM(dist=4.8, side=-1.2), vfx=[CR()], sfx=[E("pop_soft_in")])
S("stacked", at(133), "day", [], move([0, 20, -60], [40, 26, 10], [-30, 30, 6], fov=48, ease="linear"),
  vfx=[CR(load="block", slew=[{"f": 0, "v": -30}, {"f": 20, "v": 30}, {"f": 40, "v": -30}, {"f": 60, "v": 30}], cable=[{"f": 0, "v": 18}], swing=[{"f": 0, "v": 4}])],
  crowds=WORKERS(12, "cheer", 0.4, area=(-26, -28, 26, -14), n=50), sound="whoosh", sfx=[E("clock_tick", dur="shot", gain=-6), E("stone_scrape", 135, gain=-6)])

# ================================================================ 6. sunset, the fuel, the fall (138-185)
S("bysunset", at(138), "sunset", [], move([0, 22, -62], [-14, 6, 40], [-10, 8, 30], fov=44), vfx=[CR()], sound="whoosh", sfx=[E("transition"), E("wind", dur="shot", gain=-16)])
S("missing", at(140), "sunset", [A("pharaoh", CX - 14, CZ + 10, 120, "smug", faces=[(144, "angryFrown")], clips=[("pointUp", 142)])],
  cam([0, 36, -62], [CX - 8, 6, CZ + 18], push=0.12, fov=40), vfx=[CR()], sfx=[E("pop_b", 143), E("bell_pop", 145)])
S("coughed", at(146), "sunset", [], cam(cpt([-2.6, 5.5, -4.6]), [CX + 24, 12, CZ + 22], push=0.12),
  vfx=[CR(cough=[L(148) + 2, L(149) + 4])], sfx=[E("engine_idle", dur="shot", gain=-8), E("hit_low", 148, gain=-6), E("pop_c", 149), E("hit_low", 149, gain=-8)])
S("ranout", at(150), "sunset", [IN_CAB("hollowShock", faces=[(153, "scream")])], CAB_CAM(dist=5.2, side=1.6, shake=TREMBLE(L(153), 15)), vfx=[CR(fuel=True)], sfx=[E("bell_pop", 152), E("loading_soft", 153, gain=-6)])
FALL, REST = 15, 17   # the tip angle with the boss right over the apex, and where the boom comes to rest on the pyramid's face
HOOK = hookpt(cable=8, fall=FALL); APEX = [0, 36.8, -62]
S("tip", at(155), "sunset", [], cam([CX, 10, CZ - 6], [CX + 30, 6, CZ + 22], push=0.08, shake=RUMBLE(0, 40), roll=-6),
  vfx=[CR(cable=[{"f": 0, "v": 8}], tip=[{"f": 0, "v": 0}, {"f": L(157), "v": 3}, {"f": L(157) + 6, "v": 1}, {"f": L(159) + 8, "v": 6}])], sfx=[E("metal_creak", 156), E("rumble", 158, gain=-4)])
S("screamed", at(160), "sunset", [IN_CAB("scream", clips=[("grabHead", 160)])], CAB_CAM(dist=4.5, side=-1.2, shake=TREMBLE(0, 40), roll=-15),
  vfx=[CR(tip=[{"f": 0, "v": 6}])], sfx=[E("scream", 161)])
HANGER = lambda face="scream", **k: A("boss", 0, 0, 0, face, hang=0, prop="capstone", clips=[HELD("hug")], **k)
S("fell2", at(162), "sunset", [HANGER()], move([0, 30, -50], [CX + 46, 10, CZ + 30], [CX + 38, 14, CZ + 22], fov=48, shake=RUMBLE(0, 40)),
  vfx=[CR(cable=[{"f": 0, "v": 8}], tip=[{"f": 0, "v": 6}, {"f": L(165), "v": 12}], swing=[{"f": 0, "v": 8}])], sound="whoosh", sfx=[E("metal_creak", 162, gain=-4), E("whoosh_air", 163), E("crowd_gasp", 164, gain=-6)])
S("swinging", at(165), "sunset", [HANGER()], move([0, 40, -62], [-34, 30, -20], [-26, 36, -28], fov=50),
  vfx=[CR(cable=[{"f": 0, "v": 8}], tip=[{"f": 0, "v": 12}, {"f": L(170), "v": FALL}], swing=[{"f": 0, "v": 12}])], sfx=[E("whoosh_quick", 166), E("whoosh_quick", 169)])
S("stillhanging", at(171), "sunset", [HANGER("hollowShock", faces=[(175, "worried")])],
  cam([HOOK[0], HOOK[1] - 0.5, HOOK[2]], [HOOK[0] + 4, HOOK[1] + 0.5, HOOK[2] + 9], push=0.06), vfx=[CR(cable=[{"f": 0, "v": 8}], tip=[{"f": 0, "v": FALL}], swing=[{"f": 0, "v": 2}])], sfx=[E("pop_soft", 173)])
S("dropped", at(178), "sunset", [A("boss", 0, 0, 0, "worried", faces=[(181, "bigHappy")], hang=0, prop="capstone", clips=[HELD("hug"), ("raisedUp", 179)])],
  cam([HOOK[0], HOOK[1] - 2, HOOK[2]], [HOOK[0] + 10, HOOK[1] - 0.5, HOOK[2] + 15], push=0.15),
  vfx=[CR(cable=[{"f": 0, "v": 8}], tip=[{"f": 0, "v": FALL}])], sfx=[E("whoosh_short", 179)])
S("click", at(185), "capped", [], cam([APEX[0], APEX[1] + 1.2, APEX[2]], [APEX[0] + 3, APEX[1] + 2.4, APEX[2] + 7], push=0.0, shake=IMPACT(2), fov=40), sound="hit", sfx=[E("click"), E("bell_pop", at=4)])

# ================================================================ 7. Royal Bird Driver (186-217)
FALLEN = dict(tip=[{"f": 0, "v": REST}], cable=[{"f": 0, "v": 8}])
S("bowing", at(186), "capped", [A("pharaoh", -10, 4, 200, "smug", faces=[(191, "happyArcs")])], move([0, 24, -40], [-24, 5, 22], [-18, 7, 16], fov=50),
  vfx=[CR(**FALLEN)], crowds=WORKERS(13, "stunned", area=(-30, -20, -12, -6), n=24), sfx=[E("metal_creak", 187, gain=-8), E("bell_pop", 192)])
S("royal", at(195), "capped", [A("pharaoh", -3, 2, 60, "bigHappy", faces=[(198, "laugh")], clips=[("armsUp", 197)]), A("me", 2, 2, -60, "hollowShock", faces=[(199, "bigHappy")], talk=False)],
  med(-0.5, 2, side=2, dist=13, h=5, ty=4.5, push=P), vfx=[CR(**FALLEN)], crowds=WORKERS(14, "cheer", 0.9, area=(-18, -8, 18, -2), n=40),
  sfx=[E("fanfare", 197, gain=-4), E("crowd_cheer", 198, dur="shot", gain=-4)])
S("forlife", at(201), "capped", [A("me", 0, 2, 10, "laugh", clips=[("armsUp", 201)])], low(0, 2, side=-2, push=0.1), crowds=WORKERS(15, "cheer", 1.0, area=(-12, -14, 12, -6), n=30), sfx=[E("pop_b", 202)])
S("buried", at(203), "capped", [], move([CX, 4, CZ - 4], [CX + 30, 12, CZ + 30], [CX + 24, 18, CZ + 22], fov=46),
  vfx=[CR(**FALLEN, height=[{"f": 0, "v": 0}, {"f": 80, "v": -5}]), dust(CX, 1, CZ, 24, "#d8b888", 14, 8)],
  crowds=WORKERS(16, "calm", 0.2, area=(-30, -8, 24, 6), n=44, facing=180), sfx=[E("stone_scrape", dur="shot", gain=-6), E("crowd_murmur", dur="shot", gain=-10)])
S("pyramidinside", at(208), "capped", [], move([0, 18, -62], [50, 30, 30], [40, 40, 10], fov=46), sound="whoosh", sfx=[E("rumble", 209, gain=-8)])
S("steal", at(211), "capped", [A("pharaoh", 0, 6, 0, "smug", faces=[(215, "happyArcs")], talk=False)], close(0, 6, side=1.8, k=PH, push=0.05), sfx=[E("pop_soft", 214)])

# ================================================================ 8. today (218-244)
S("scientists", at(218), "today", [A("scientist", 0, -24, 180, "worried", faces=[(221, "nervous")], clips=[("grabHead", 222)])], med(0, -24, side=-3, dist=-12, push=P),
  sound="whoosh", sfx=[E("transition"), E("paper", 221, gain=-6)])
S("explain", at(224), "today", [A("scientist", 0, -24, 200, "blank", faces=[(228, "worried")], clips=[("shrugOut", 225)])], close(0, -24, side=-1.6, dist=-8, push=0.05), sfx=[E("pop_c", 226)])
S("stones", at(228), "today", [], move([0, 6, -29], [6, 2, -16], [4, 30, -18], fov=50, target2=[0, 34, -62]), sfx=[E("whoosh_air", 229)])
S("never", at(231), "today", [A("me", 3, -14, 200, "nervous", faces=[(235, "worried")], talk=True), A("scientist", -6, -20, 150, "blank", look=[0.02, 0])], med(1, -16, side=-3, dist=-12, push=P), sfx=[E("pop_soft_in")])
S("accidentally", at(238), "today", [A("me", 3, -14, 160, "smug", faces=[(239, "nervous")], talk=True)], close(3, -14, side=-1.2, dist=-7.5, push=0.05, shake=TREMBLE(L(240), 10)), sfx=[E("pop_b", 239)])
S("pyramids", at(242), "today", [], move([0, 30, -62], [12, 4, 30], [6, 12, 6], fov=50, ease="easeInQuad"), sound="whoosh", sfx=[E("riser", 242, gain=-4)])
S("end", 0, "today", [], move([0, 26, -62], [-20, 30, 48], [-16, 32, 40], fov=46), cueSound=0, sound="hit", sfx=[E("hit_low")])
shots[-1].pop("cue")

# every face must stay alive: an actor left on one expression gets a second one half-way through the shot
for i, s in enumerate(shots):
    if "cue" not in s: continue
    nxt = shots[i + 1].get("cue", len(W) - 1) if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/pyramid-crane.wav", "names": ["Pharaoh", "Egypt", "Egyptians", "Ancient", "Royal", "Bird", "Driver"], "sfx": ["click"], "endHoldFrames": 48,
         "soundWords": [{"afterWord": 244, "text": "PYRAMIDS."}], "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
