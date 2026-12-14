"""Writes story.json for 'I SOLD ICE CREAM TO THE VIKINGS...'. Shots in order, each with the word index it starts on.
usage: python projects/viking-icecream/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

# ---------------------------------------------------------------- looks: summer town -> crisp winter day -> golden dusk for the battle and the coda
SUMMER = {"sky": {"top": "#4f86d8", "horizon": "#b4d2f4", "gradientHeight": 0.5, "haze": "#e2edf9", "hazeHeight": 0.06, "cloudLight": "#ffffff", "cloudDark": "#aebcd8", "cloudCover": 0.3, "cloudScale": 1.3, "cloudSeed": 5},
          "fog": {"color": "#dfe4ee", "density": 0.003},
          "lights": {"hemi": {"sky": "#e8e2f0", "ground": "#9a8a76", "intensity": 0.9}, "key": {"color": "#ffe6c4", "intensity": 2.8, "from": [0.5, 0.62, 0.62], "shadow": True}}}
SCENES = {
    "town":    dict(set="waterStreet", setParams={"flames": False}, look="DAY_SUN", lookOverrides=SUMMER, shadow={"focus": [0, 0, -6], "extent": 50}),
    "village": dict(set="vikingVillage", setParams={}, look="WINTER_DAY", shadow={"focus": [0, 0, -4], "extent": 46}),
    "shore":   dict(set="vikingVillage", setParams={}, look="WINTER_DUSK", shadow={"focus": [0, 0, -66], "extent": 60}),
    "dusk":    dict(set="vikingVillage", setParams={"lit": 0.6}, look="WINTER_DUSK", shadow={"focus": [0, 0, -4], "extent": 46}),
}

# ---------------------------------------------------------------- helpers (as in the Rome generator)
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
def med(x, z, side=3.0, dist=11.5, h=4.4, ty=3.9, k=1.0, **kw): return cam([x, ty * k, z], [x + side * k, h * k, z + dist * k], **kw)
def close(x, z, side=1.6, dist=8.0, h=4.8, ty=4.7, k=1.0, **kw): return cam([x, ty * k, z], [x + side * k, h * k, z + dist * k], **kw)
def low(x, z, side=2.5, dist=10.5, k=1.0, **kw): return cam([x, 5.7 * k, z], [x + side * k, 2.4, z + dist * k], **kw)   # hero angle from below
def wide(x, z, side=7, dist=30, h=8, ty=5, **kw): return cam([x, ty, z], [x + side, h, z + dist], **kw)
def track(target, frm, delta, shake=None):
    c = {"fov": 47, "keys": [{"u": 0, "pos": list(frm), "target": list(target)}, {"u": 1, "pos": [frm[i] + delta[i] for i in range(3)], "target": [target[i] + delta[i] for i in range(3)], "ease": "linear"}]}
    if shake: c["shake"] = shake
    return c
def crane(target, frm, to, fov=50, ease="easeOutQuad"): return {"fov": fov, "keys": [{"u": 0, "pos": list(frm), "target": list(target)}, {"u": 1, "pos": list(to), "target": list(target), "ease": ease}]}
IMPACT = lambda f=0: [{"f0": f, "f1": f + 10, "ampDeg": [0.6, 0.6], "mode": "alt", "decay": 0.75}]
RUMBLE = lambda f=0, n=50: [{"f0": f, "f1": f + n, "ampDeg": [0.05, 0.6], "mode": "alt", "bursts": 2}]
TREMBLE = lambda f=0, n=25: [{"f0": f, "f1": f + n, "ampDeg": [0.3, 0.4], "mode": "random"}]
CUE = [0]
L = lambda w: fr(w) - fr(CUE[0])
def at(cue): CUE[0] = cue; return cue
E = lambda t, w=None, **k: {"type": t, **({"word": w} if w is not None else {"at": 0}), **k}
U, C, CH = 1.3, 1.45, 1.0   # Ulf's and the chief's sizes

def crowd(area, n, facing=0, cheer=0.0, seed=1, **kw): return {"palette": "viking", "count": n, "area": list(area), "facing": facing, "cheer": cheer, "seed": seed, **kw}
def VIK(seed=1, mood="calm", cheer=0.0, z0=-26, z1=-10, n=30, x0=-9, x1=9, **kw):
    return [crowd([x0, z0, x1, z1], n, 0, cheer, seed, mood=mood, **kw), crowd([x0 - 3, z0 - 12, x1 + 3, z0 - 2], n // 2, 0, cheer, seed + 5, mood=mood)]
def cart(x, z, yaw=0, **kw): return {"type": "icecart", "pos": [x, 0, z], "yaw": yaw, **kw}
def goat(x, z, yaw=0, state="angry", **kw): return {"type": "goat", "pos": [x, 0, z], "yaw": yaw, "state": state, **kw}
def ship(x, z, yaw=180, **kw): return {"type": "longship", "pos": [x, kw.pop("y", 0), z], "yaw": yaw, **kw}
ENEMY_SAIL = ["#2b2f3a", "#c8c2b0"]
def snowfall(n=900, centre=(0, 12, -4)): return {"type": "rain", "count": n, "box": [40, 26, 30], "centre": list(centre), "length": 0.16, "width": 0.07, "color": "#ffffff", "opacity": 0.85}
def roofsnow(x, y, z, n=26): return {"type": "steam", "pos": [x, y, z], "count": n, "spread": 9, "rise": -7, "size": 3.6, "period": 36, "color": "#ffffff", "opacity": 0.95}
def frost(x, y, z): return {"type": "steam", "pos": [x, y, z], "count": 10, "spread": 1.2, "rise": 1.2, "size": 1.0, "period": 50, "color": "#cfe8ff", "opacity": 0.55}
def props(*items): return {"type": "props", "items": [dict(i) for i in items]}
SHIELD = lambda x, y, z: props(dict(shape="cyl", pos=[x, y, z], size=[1.8, 0.22, 1.8], color="#b3262e"), dict(shape="cyl", pos=[x, y + 0.1, z], size=[0.35, 0.12, 0.35], color="#8a8d91"))
ICEHELM = lambda x, y, z: props(*[dict(shape="box", pos=[x + dx, y + dy, z + dz], size=[0.7, 0.6, 0.7], color="#cfe8ff", rotY=r) for dx, dy, dz, r in [(0.5, 0, 0.2, 20), (-0.5, 0.1, 0.1, -15), (0, 0.45, -0.2, 40), (0.2, 0.3, 0.5, 5)]])
HONEY = lambda x, y, z: props(dict(shape="cyl", pos=[x, y, z], size=[0.35, 0.6, 0.3], color="#d99a2a"), dict(shape="cyl", pos=[x, y + 0.35, z], size=[0.2, 0.15, 0.2], color="#7a5434"))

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
    out = list(sfx)
    if scene in ("village", "shore", "dusk"): out.append({"type": "wind", "at": 0, "dur": "shot", "gain": -17})
    out = [x for x in out if os.path.exists(os.path.join(HERE, "..", "..", "sfx", x["type"] + ".wav"))]
    if out: s["sfx"] = out
    shots.append(s)

# positions: the square is round the origin; the cart stands at (2, -1); the narrator at (-1.5, 1); Ulf comes from the street
CART = lambda **k: cart(2.5, -1.5, -20, **k)

# ================================================================ 1. the accident (0-34)
S("pushing", at(0), "town", [A("me", -3, 2, 90, "happyArcs", faces=[(1, "nervous")], clips=[HELD("presentPlate")], path=[{"f": 0, "pos": [-3.5, 2]}, {"f": 44, "pos": [-1, 2]}])],
  track([-0.6, 4.6, 2], [0.8, 5.8, 16], [2.5, 0, 0]), vfx=[cart(-0.6, 2, 0, path=[{"f": 0, "pos": [-1.1, 2]}, {"f": 44, "pos": [1.4, 2]}])], sfx=[E("pop_soft_in"), E("cart", gain=-10, dur="shot")])
S("back", at(3), "village", [], crane([0, 4, -30], [30, 70, 70], [12, 22, 34]), vfx=[snowfall(1400, (0, 20, -20))], crowds=VIK(1, n=24, walk=0.5, bothWays=True),
  sound="whoosh", sfx=[E("transition"), E("clock_tick", gain=-8)])
S("while", at(6), "town", [A("me", 0, 2, 25, "smug", faces=[(9, "happyArcs")], clips=[HELD("presentPlate")])], close(0, 2, side=-1.8, ty=5.1, h=5.3), vfx=[cart(2.6, 2, 0, umbrella=False)], sfx=[E("bell_pop", 10)])
S("landed", at(12), "village", [A("me", -1.5, 1.5, 10, "hollowShock", faces=[(16, "blank")], clips=[HELD("sitLanded")])],
  wide(0, -1, side=5, dist=18, h=6, ty=3.5, push=P, shake=IMPACT(0)), vfx=[CART(tilt=8), snowfall(600)], crowds=[crowd([-10, -18, 10, -8], 18, 0, 0, 2, mood="stunned")],
  sound="hit", sfx=[E("hit_low", 13), E("crowd_gasp", 17)])
S("ringing", at(19), "village", [A("me", -1.5, 1, 15, "nervous", faces=[(22, "worried")], clips=[("handUpQuick", 20)])], close(-1.5, 1, side=1.8), vfx=[CART()],
  sfx=[E("bell_pop", 20), E("bell_pop", 23)])
S("giant", at(24), "village", [A("ulf", 3, -5, -20, "angryFrown", faces=[(28, "grittedAngry")], prop="axe")], low(3, -5, side=2, k=U, whip=-8),
  crowds=VIK(3, mood="worried", z0=-30, z1=-16), sound="whoosh", sfx=[E("whoosh_quick"), E("stomp_heavy", 26), E("pop_c", 28)])
S("axe", at(29), "village", [A("ulf", 3, -3, -25, "grittedAngry", prop="axe", clips=[("armsUp", 29)]), A("me", -2.5, 2, 150, "nervous", talk=False)],
  cam([1, 5.8, -2], [-7.5, 6.4, 13], push=0.2), vfx=[CART()], crowds=VIK(3, mood="worried", z0=-30, z1=-16), sfx=[E("sword_draw", 30), E("pop_b", 33)])

# ================================================================ 2. two scoops (35-66)
S("naturally", at(35), "village", [A("me", -1.5, 1, 15, "smug")], close(-1.5, 1, side=1.4), vfx=[CART()], sfx=[E("pop_soft_in")])
S("smiled", at(37), "village", [A("me", -1.5, 1, 30, "bigHappy", prop="cone", clips=[("presentPlate", 37)])], close(-1.5, 1, side=-1.6, dist=8.5), vfx=[CART()], sfx=[E("pop_b", 38), E("bell_pop", 40)])
S("scoops", at(41), "village", [A("me", -2, 1.5, 60, "bigHappy", faces=[(45, "laugh")], prop="cone", clips=[HELD("presentPlate")]), A("ulf", 3, 0, -70, "blank", prop="axe", look=[-0.03, 0.02])],
  med(0.5, 0.5, side=-1, dist=15, h=5.5, ty=4.6, push=P), vfx=[CART()], crowds=VIK(4, mood="stunned", z0=-28, z1=-14), sfx=[E("money", 43, gain=-6), E("pop_c", 47)])
S("bite", at(48), "village", [A("ulf", 0, 0, 0, "blank", faces=[(51, "hollowShock")], prop="cone", clips=[HELD("presentPlate")])], close(0, 0, side=1.4, k=U), sfx=[E("crunch", 50), E("pop_soft", 51)])
S("grabbed", at(52), "village", [A("ulf", 0, 0, 0, "hollowShock", faces=[(56, "scream")], clips=[("grabHead", 54)])], med(0, 0, side=-2.5, k=U, push=P),
  vfx=[frost(0, 6.6, 0.5)], sfx=[E("whoosh_short", 54), E("pop_b", 56)])
S("screamed", at(58), "village", [A("ulf", 0, 0, 0, "scream", clips=[HELD("grabHead")])], cam([0, 6.0, 0], [0, 6.0, 7.5], push=0.05, shake=TREMBLE(0, 60)),
  vfx=[frost(0, 6.6, 0.5)], sound="hit", sfx=[E("scream", 58), E("riser_burst", gain=-6)])
S("roofs", at(62), "village", [], cam([-14, 8, -22], [4, 6, 6], push=P, shake=RUMBLE(0, 40)),
  vfx=[roofsnow(-16, 9.5, -10), roofsnow(-16, 9.5, -30), roofsnow(16, 9.5, -16), roofsnow(16, 9.5, -36)], sfx=[E("rumble", 62), E("whoosh_air", 64)])
S("running", at(67), "village", [], track([0, 4, -10], [2, 5, 10], [0, 0, -6]),
  crowds=[crowd([-9, -30, 9, -6], 34, 180, 0, 7, mood="worried", walk=1.0, run=True, walkDir=0)], sound="whoosh", sfx=[E("crowd_panic", dur="shot", gain=-6), E("snow_steps", dur="shot", gain=-4), E("stomp_heavy", 71)])

# ================================================================ 3. the cold is inside me (74-108)
S("pointed", at(74), "village", [A("ulf", 0, -1, 10, "bigHappy", faces=[(80, "angryTalk")], clips=[("pointUp", 75)])], med(0, -1, side=3, k=U, push=P),
  crowds=VIK(8, mood="stunned", z0=-24, z1=-10), sfx=[E("pop_soft", 75), E("crowd_gasp", 78)])
S("inside", at(81), "village", [A("ulf", 0, -1, 0, "angryTalk", faces=[(84, "bigHappy")], clips=[HELD("pointUp")])], close(0, -1, side=-1.4, k=U, shake=TREMBLE(L(85), 15)), sfx=[E("pop_b", 83)])
S("fear", at(86), "village", [A("ulf", 0, -1, 0, "bigHappy", faces=[(88, "laugh")], clips=[("armsUp", 87)])], low(0, -1, side=-2, k=U, push=0.1),
  crowds=VIK(8, mood="stunned", z0=-24, z1=-10), sfx=[E("riser", 86), E("stomp_heavy", 87)])
S("brave", at(89), "village", [A("ulf", 2, -3, 10, "laugh", clips=[HELD("cheerLoop")])], wide(0, -10, side=-6, dist=26, h=9, ty=6, push=P),
  crowds=VIK(9, mood="cheer", cheer=0.8, z0=-24, z1=-6, n=40), sound="whoosh", sfx=[E("crowd_cheer", dur="shot", gain=-3), E("whoosh_air", 89)])
S("tub", at(96), "village", [A("me", -1.5, 1, 15, "worried", faces=[(100, "nervous")], prop="tub")], close(-1.5, 1, side=1.4), vfx=[CART(open=False)], sfx=[E("pop_soft", 100)])
S("promised", at(102), "village", [A("me", -1.5, 1, 10, "bigHappy", faces=[(105, "nervous")], clips=[("handUpQuick", 104)])], med(-1.5, 1, side=-3, push=P),
  vfx=[CART(open=False)], crowds=VIK(10, mood="cheer", cheer=0.7, z0=-18, z1=-6), sfx=[E("crowd_cheer", 104, dur="shot", gain=-6), E("pop_b", 107)])

# ================================================================ 4. no freezer, no sugar, one angry goat (109-146)
S("problem", at(109), "village", [A("me", -1.5, 1, 15, "deadpan", faces=[(110, "hollowShock")])], close(-1.5, 1, side=-1.4), vfx=[CART(open=False)], sound="hit", sfx=[E("hit_low", 110)])
S("freezer", at(111), "village", [A("me", -1.5, 1, 20, "worried", faces=[(115, "nervous")], clips=[("shrugOut", 113)])], med(-1, 0, side=3, push=P), vfx=[CART(open=False)], sfx=[E("pop_soft", 113), E("pop_c", 115)])
S("milk", at(117), "village", [A("me", -1.5, 1, 15, "nervous")], close(-1.5, 1, side=1.6, shake=TREMBLE(0, 20)), vfx=[CART(open=False)], sfx=[E("click", 119)])
S("goat", at(120), "village", [A("maid", -2.5, -6, 30, "smug")], cam([-0.8, 3.0, -6], [4, 4.2, 5], push=0.15, whip=6),
  vfx=[goat(0.5, -6, -40, states=[{"f": 0, "v": "stand"}, {"f": L(124), "v": "angry"}])], sound="whoosh", sfx=[E("whoosh_quick"), E("goat", 124), E("stomp_heavy", 125)])
S("honey", at(126), "village", [A("me", -1.5, 1, 40, "smug", prop="spoon", clips=[("presentPlate", 127)])], cam([-0.4, 3.9, 0], [3, 5.2, 9.5], push=0.12),
  vfx=[CART(), HONEY(1.6, 3.3, -0.4)], sfx=[E("pop_b", 127), E("chew", 129)])
S("sheep", at(131), "village", [A("ulf", 0, -1, 0, "disgust", prop="spoon", clips=[HELD("presentPlate")])], close(0, -1, side=1.4, k=U), sfx=[E("spit", 132), E("pop_c", 133)])
S("stirred", at(134), "village", [A("me", -2.5, 0.5, 70, "bigHappy", prop="spoon", clips=[HELD("presentPlate")]), A("ulf", 1.2, 0, -80, "nervous", talk=False)],
  med(-0.6, 0, side=0.5, dist=15, h=5.6, ty=4.8, push=0.15), sfx=[E("stone_scrape", 136), E("pop_soft", 139)])
S("froze", at(141), "village", [A("ulf", 0, -1, 0, "blank", faces=[(143, "hollowShock")])], close(0, -1, side=-1.4, k=U, shake=TREMBLE(L(143), 20)),
  vfx=[ICEHELM(0, 6.9, -1), frost(0, 7.0, -1)], sfx=[E("ice_crack", 143), E("hiss", 143, gain=-6), E("crowd_laugh", 145, gain=-8)])

# ================================================================ 5. enemy ships (147-170): the light turns to dusk
S("horn", at(147), "shore", [A("chief", -2, -60, 180, "angryTalk", prop="horn", clips=[("handUpQuick", 148)])], cam([-2, 7.4, -60], [1.5, 7.4, -73], push=0.1),
  sound="hit", sfx=[E("horn", 149), E("riser_fear", 147, gain=-8)])
S("ships", at(152), "shore", [], cam([-1, 5, -108], [-10, 5.5, -64], push=0.15, fov=26),
  vfx=[ship(0, -120, 165, sail=ENEMY_SAIL, path=[{"f": 0, "pos": [0, -140]}, {"f": 120, "pos": [-2, -102]}]), ship(-30, -150, 170, sail=ENEMY_SAIL, path=[{"f": 0, "pos": [-30, -170]}, {"f": 120, "pos": [-28, -145]}]), ship(32, -160, 160, sail=ENEMY_SAIL)],
  sound="whoosh", sfx=[E("whoosh_air"), E("crowd_gasp", 153)])
S("kicked", at(154), "dusk", [A("chief", 2, -4, -30, "angryFrown", faces=[(156, "angryTalk")], clips=[("kick", 156)])], med(2, -3, side=-3, k=C, push=P),
  vfx=[cart(4.5, -1.5, -20)], crowds=VIK(12, mood="worried", z0=-28, z1=-14), sfx=[E("stomp_heavy", 156), E("cart", 157, gain=-6), E("pop_b", 158)])
S("pointed2", at(160), "dusk", [A("chief", 2, -4, -30, "angryTalk", clips=[("reachForward", 160)]), A("me", -3, 2, 150, "nervous", talk=False)],
  cam([1, 6.8, -3], [-8, 7.2, 13], push=0.2), vfx=[cart(4.5, -1.5, -20, tilt=14)], sfx=[E("pop_c", 161)])
S("iceman", at(163), "dusk", [A("chief", 0, -2, 0, "angryTalk", faces=[(165, "angryFrown")])], close(0, -2, side=1.4, k=C), sfx=[E("pop_soft", 164)])
S("warriors", at(167), "dusk", [A("chief", 0, -2, 10, "angryTalk", clips=[("reachForward", 167)])], med(0, -2, side=-3, k=C, push=P),
  crowds=VIK(13, mood="worried", z0=-22, z1=-10, n=36), sfx=[E("stomp_heavy", 170)])

# ================================================================ 6. fifty spoonfuls (171-208)
LINE = lambda seed=14, mood="calm", cheer=0.0: [crowd([-14, -9, 14, -7], 26, 0, cheer, seed, mood=mood), crowd([-14, -13, 14, -11], 24, 0, cheer, seed + 1, mood=mood)]
S("gave", at(171), "dusk", [A("me", -8, -3, 0, "bigHappy", prop="spoon", clips=[HELD("presentPlate")], path=[{"f": 0, "pos": [-8, -3]}, {"f": 84, "pos": [6, -3]}])],
  track([-8, 4.4, -5], [-6, 5.6, 7], [14, 0, 0]), crowds=LINE(14, "worried"), sfx=[E("snow_steps", dur="shot", gain=-8), E("pop_b", 173), E("pop_soft", 176), E("pop_c", 178)])
S("same", at(179), "dusk", [], crane([0, 3, -10], [0, 30, 14], [0, 24, 8]), crowds=LINE(15, "worried"), sfx=[E("clock_tick", 179, gain=-4), E("pop_b", 182)])
S("screamed2", at(183), "dusk", [], wide(0, -10, side=4, dist=22, h=6, ty=5, push=P, shake=RUMBLE(L(188), 45)),
  crowds=[crowd([-14, -9, 14, -7], 26, 0, 1.0, 16, mood="panic"), crowd([-14, -13, 14, -11], 24, 0, 1.0, 17, mood="panic")], vfx=[roofsnow(-16, 9.5, -14), roofsnow(16, 9.5, -20)],
  sound="hit", sfx=[E("scream", 188), E("crowd_panic", 188, dur="shot"), E("riser_burst", gain=-4)])
ENEMY_DECK = lambda: [A("enemy", 0, -87, 0, "blank", faces=[(192, "hollowShock")]), A("enemy", 2.2, -89, -10, "blank", faces=[(193, "scream")])]
S("heard", at(190), "shore", ENEMY_DECK(), cam([1, 5.2, -88], [4, 8, -74], push=0.12), vfx=[ship(1, -94, 0, y=-1.1, row=0.4)], sfx=[E("crowd_gasp", 191), E("pop_soft", 193)])
S("oars", at(194), "shore", [], cam([0, 3, -96], [12, 5, -88], push=P), vfx=[ship(0, -96, 20, row=0)], sfx=[E("oars", gain=-6, dur="shot"), E("splash", 195), E("wood_snap", 196)])
S("spun", at(197), "shore", [], cam([0, 5, -120], [-8, 14, -64], push=0.1),
  vfx=[ship(0, -110, sail=ENEMY_SAIL, path=[{"f": 0, "pos": [0, -108]}, {"f": 25, "pos": [6, -112]}, {"f": 60, "pos": [4, -126]}]),
       ship(-26, -135, sail=ENEMY_SAIL, path=[{"f": 0, "pos": [-26, -133]}, {"f": 25, "pos": [-20, -138]}, {"f": 60, "pos": [-24, -152]}])], sound="whoosh", sfx=[E("whoosh_quick"), E("splash", 199)])
S("home", at(201), "shore", [A("ulf", -5.5, -62, 175, "laugh", clips=[HELD("cheerLoop")], prop="axe"), A("warrior", 5.5, -63, 185, "bigHappy", clips=[HELD("cheerLoop")])],
  cam([2, 4, -112], [0, 8, -52], push=0.1, fov=28),
  vfx=[ship(4, -130, 0, sail=ENEMY_SAIL, row=1.6, path=[{"f": 0, "pos": [4, -100]}, {"f": 120, "pos": [4, -190]}]), ship(-24, -150, 0, sail=ENEMY_SAIL, row=1.6, path=[{"f": 0, "pos": [-24, -118]}, {"f": 120, "pos": [-24, -210]}])],
  crowds=[crowd([-12, -66, 12, -60], 24, 180, 0.8, 18, mood="cheer")], sfx=[E("crowd_cheer", dur="shot", gain=-3), E("oars", dur="shot", gain=-10), E("splash", 203, gain=-6)])

# ================================================================ 7. berserk (209-244)
S("lifted", at(209), "dusk", [A("me", 0, 1, 10, "hollowShock", faces=[(213, "bigHappy")], clips=[HELD("raisedUp")]), A("warrior", -1.9, 1, 15, "laugh", clips=[HELD("armsUp")]), A("warrior2", 1.9, 1, -15, "bigHappy", clips=[HELD("armsUp")]), A("chief", 0, -3, 0, "laugh", clips=[("armsUp", 211)])],
  cam([0, 6.2, 0], [2.5, 3.2, 14], push=P, rise=1.5), vfx=[SHIELD(0, 3.3, 1)], crowds=VIK(19, mood="cheer", cheer=0.9, z0=-16, z1=-4, n=36),
  sound="whoosh", sfx=[E("whoosh_air", 211), E("crowd_cheer", 211, dur="shot", gain=-3)])
S("berserk", at(217), "dusk", [A("chief", 0, -2, 0, "angryTalk", faces=[(220, "laugh")], clips=[("armsUp", 220)])], low(0, -2, side=2, k=C, push=0.1),
  crowds=VIK(20, mood="cheer", cheer=0.8, z0=-22, z1=-10), sfx=[E("pop_b", 219), E("stomp_heavy", 221), E("crowd_cheer", 221, gain=-4)])
S("battle", at(222), "dusk", [A("warrior", -2, 0, 20, "hollowShock", faces=[(226, "scream")], prop="spoon", clips=[("grabHead", 227)]), A("warrior2", 2.5, -1, -20, "scream", clips=[HELD("grabHead")])],
  med(0, -0.5, side=-3, dist=13, push=P, shake=TREMBLE(L(227), 25)), crowds=VIK(21, mood="panic", cheer=0.6, z0=-22, z1=-10), sfx=[E("chew", 225), E("scream", 227, gain=-4)])
S("which", at(230), "dusk", [A("me", -1.5, 1, 20, "smug", faces=[(235, "happyArcs")], prop="cone", clips=[HELD("presentPlate")])], close(-1.5, 1, side=1.4), vfx=[CART()], sfx=[E("whoosh_air"), E("clock_tick", gain=-6)])
S("sold", at(238), "dusk", [A("me", -1.5, 1, 20, "bigHappy", faces=[(242, "laugh")], prop="cone", clips=[HELD("presentPlate")])],
  crane([0, 4, -2], [-3, 4.6, 9], [-8, 14, 26]), vfx=[CART()], crowds=[crowd([2, -16, 6, -4], 20, 180, 0.3, 22, mood="cheer"), crowd([-12, -24, 12, -14], 24, 0, 0.3, 23, mood="calm")],
  sfx=[E("bell_pop", 239), E("money", 241, gain=-6), E("camera_shutter", 244)])

# every face must stay alive: an actor left on one expression gets a second one half-way through the shot
for i, s in enumerate(shots):
    nxt = shots[i + 1]["cue"] if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/viking-icecream.wav", "names": ["Ulf", "Viking", "Vikings"], "sfx": [], "endHoldFrames": 32, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
