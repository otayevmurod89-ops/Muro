"""Writes story.json for 'I OPENED A COFFEE SHOP FOR PIRATES'. 9:16 (1080x1920). Shots in order, each with its cue word.
The hook: cold open on the plank (sharks, sword, the crushed cup, the latte) with a cut every ~0.8 s, and the last
words "...a coffee shop for" loop straight back into "Pirates".
usage: python3 projects/pirate-coffee/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

# ---------------------------------------------------------------- the ship: where everything stands
# deck at y=0, bow toward +Z; main deck clear from z -14 to 18, |x| < 6.5; masts at z 13 (fore), -1 (main), -18 (mizzen)
PLANK = [4, -1, 8]            # the plank: at z=4 on the port side (x<0), 8 studs long; its top is at y 2.05
PY = 2.05
CANNONS = [-11, -6, 10.5, 15]
HERO_CANNON = (-4.55, 0)      # our cannon on the port side, barrel pointing out to sea (-x)
COUNTER = (4.6, 6)            # the crate counter on the starboard side with the coffee machine on it
SHARKS = lambda **k: {"type": "sharkFins", "centre": [-17, 4], "radius": 5, "count": 3, "y": -5, "scale": 1.5, **k}
SEA_SUN = {"sun": [-0.55, 0.62, 0.45]}

def deck(**k): return {"plank": PLANK, "cannonsAt": CANNONS, "sea": SEA_SUN, **k}
DAY_FOG = {"fog": {"color": "#cfe0ee", "density": 0.0016}}
EVENING = {"sky": {"top": "#3a5a9a", "horizon": "#f6c08a", "gradientHeight": 0.4, "haze": "#f8d0a0", "hazeHeight": 0.05, "cloudLight": "#ffd8b0", "cloudDark": "#8a7a9a", "cloudCover": 0.35, "cloudScale": 1.0, "cloudSeed": 14,
           "sun": {"color": "#fff0c8", "size": 1.8, "intensity": 5, "glow": "#ffb060", "glowSize": 5, "glowStrength": 0.9}},
           "fog": {"color": "#e8c8a8", "density": 0.0014},
           "lights": {"hemi": {"sky": "#b8c0e0", "ground": "#7a6050", "intensity": 1.4}, "key": {"color": "#ffc890", "intensity": 3.1, "from": [-0.6, 0.38, 0.6], "shadow": True, "softness": 3}}}
CAFE = {"width": 24, "depth": 16, "height": 10, "wall": "#8e5c44", "wallDark": "#6e4232", "mortar": "#cdbba8", "brickRows": 18, "brickRepeat": 4,
        "tile": "#2e5a52", "tileDark": "#21423c", "tileBand": [6.4, 7.0], "stoneBand": None, "floor": "#7a5a40", "floorDark": "#5a402c", "ceiling": "#3a302a",
        "window": {"z": -1.5, "width": 6, "y0": 3.0, "y1": 8.6, "glow": 1.0, "sky": "#e8f0f8"}, "table": None, "chairs": []}
SCENES = {
    "cafe":    dict(set="kitchen", setParams=CAFE, look="CAFE_WARM", shadow={"focus": [0, 0, -3], "extent": 14}),
    "deck":    dict(set="shipDeck", setParams=deck(), look="SEA_DAY", lookOverrides=DAY_FOG, shadow={"focus": [0, 0, 3], "extent": 20}),
    "plank":   dict(set="shipDeck", setParams=deck(), look="SEA_DAY", lookOverrides=DAY_FOG, shadow={"focus": [-8, 0, 4], "extent": 14}),
    "mast":    dict(set="shipDeck", setParams=deck(), look="SEA_DAY", lookOverrides=DAY_FOG, shadow={"focus": [0, 10, -1], "extent": 26}),
    "night":   dict(set="shipDeck", setParams=deck(night=True), look="SEA_NIGHT", shadow={"focus": [0, 0, 2], "extent": 18}),
    "fogdeck": dict(set="shipDeck", setParams=deck(), look="SEA_FOG", shadow={"focus": [-3, 0, 3], "extent": 18}),
    "sea":     dict(set="openSea", setParams={"sea": SEA_SUN}, look="SEA_DAY", lookOverrides=DAY_FOG, shadow={"focus": [0, 8, 0], "extent": 50}),
    "fogsea":  dict(set="openSea", setParams={"sea": SEA_SUN}, look="SEA_FOG", shadow={"focus": [0, 8, -10], "extent": 40}),
    "navy":    dict(set="shipDeck", setParams={"navy": True, "flag": "navy", "cannonsAt": [-10, -4.5, 6.5, 12], "sea": SEA_SUN}, look="SEA_DAY", lookOverrides={"fog": {"color": "#d0dae2", "density": 0.004}}, shadow={"focus": [0, 0, 2], "extent": 18}),
    "navysea": dict(set="openSea", setParams={"sea": SEA_SUN}, look="SEA_DAY", lookOverrides={"fog": {"color": "#d0dae2", "density": 0.003}}, shadow={"focus": [0, 2, 0], "extent": 34}),
    "end":     dict(set="shipDeck", setParams=deck(flag="cup"), look="SEA_DAY", lookOverrides=EVENING, shadow={"focus": [2, 0, 5], "extent": 20}),
    "endsea":  dict(set="openSea", setParams={"sea": {"sun": [-0.6, 0.38, 0.6], "sky": "#5a7ab0", "horizon": "#f6d0a8", "sunColor": "#ffd090"}}, look="SEA_DAY", lookOverrides=EVENING, shadow={"focus": [0, 8, 0], "extent": 50}),
}

# ---------------------------------------------------------------- helpers (from the earlier generators)
def A(ch, x, z, yaw=0, face="neutralTalk", faces=(), clips=(), **kw):
    a = {"character": ch, "pos": [x, z], **({} if yaw is None else {"yaw": yaw}), "faces": [{"f": 0, "v": face}] + [{"word": w, "v": v} if w >= 0 else {"f": -w - 1000, "v": v} for w, v in faces]}
    if clips: a["clips"] = [({"clip": c, "word": w} if isinstance(w, int) and w >= 0 else {"clip": c, "at": -w - 1000}) for c, w in clips]
    a.update(kw); return a
TALKERS = {"neutralTalk", "bigHappy", "smug", "angryTalk", "dotSmile", "worried", "deadpan", "happyArcs", "angryFrown", "nervous", "laugh", "eyesClosedTalk"}
PAIR = {"neutralTalk": "eyesClosedTalk", "bigHappy": "laugh", "laugh": "bigHappy", "worried": "nervous", "nervous": "worried", "blank": "worried", "deadpan": "blank", "smug": "happyArcs",
        "dotSmile": "happyArcs", "happyArcs": "dotSmile", "angryFrown": "angryTalk", "angryTalk": "angryFrown", "hollowShock": "blank", "scream": "hollowShock", "grittedAngry": "angryTalk", "disgust": "deadpan"}
AT = lambda f: -1000 - f   # a clip/face at local frame f instead of on a word
P = 0.3

def cam(target, frm, push=0.2, whip=None, out=None, shake=None, fov=47, rise=0, roll=None, to=None, drift=True):
    t = list(target); p0 = list(frm)
    near = math.dist(p0, t) < 9.5
    p1 = list(to) if to else [p0[i] + (t[i] - p0[i]) * (min(push, 0.08) if near else push * 1.3) for i in range(3)]; p1[1] += rise
    if not to and drift: p1[0] += 0.6 * (1 if p0[0] >= t[0] else -1) * (-1 if len(shots) % 2 else 1)
    keys = []
    if whip: keys += [{"f": -1, "pos": p0, "target": [t[0] + whip, t[1], t[2]]}, {"f": 4, "pos": p0, "target": t, "ease": "easeOutCubic"}]
    else: keys += [{"u": 0, "pos": p0, "target": t}]
    if out: keys += [{"u": 0.9, "pos": p1, "target": t, "ease": "linear"}, {"u": 1.07, "pos": p1, "target": [t[0] + out, t[1], t[2]], "ease": "easeInQuart"}]
    else: keys += [{"u": 1, "pos": p1, "target": t, "ease": "linear"}]
    c = {"fov": fov, "keys": keys}
    if shake: c["shake"] = shake
    if roll: c["roll"] = roll
    return c
def close(x, z, side=1.6, dist=8.0, h=4.9, ty=4.75, y=0, **kw): return cam([x, ty + y, z], [x + side, h + y, z + dist], **kw)
def med(x, z, side=3.0, dist=12.5, h=4.6, ty=3.9, y=0, **kw): return cam([x, ty + y, z], [x + side, h + y, z + dist], **kw)
def move(target, frm, to, fov=47, ease="easeOutQuad", target2=None, shake=None):
    c = {"fov": fov, "keys": [{"u": 0, "pos": list(frm), "target": list(target)}, {"u": 1, "pos": list(to), "target": list(target2 or target), "ease": ease}]}
    if shake: c["shake"] = shake
    return c
IMPACT = lambda f=0: [{"f0": f, "f1": f + 10, "ampDeg": [0.6, 0.6], "mode": "alt", "decay": 0.75}]
RUMBLE = lambda f=0, n=50: [{"f0": f, "f1": f + n, "ampDeg": [0.05, 0.6], "mode": "alt", "bursts": 2}]
TREMBLE = lambda f=0, n=25: [{"f0": f, "f1": f + n, "ampDeg": [0.3, 0.4], "mode": "random"}]
SWAY = lambda n=200: [{"f0": 0, "f1": n, "ampDeg": [0.15, 0.25], "mode": "alt", "bursts": 1}]   # the deck rolling gently
CUE = [0]
L = lambda w: fr(w) - fr(CUE[0])
def at(cue): CUE[0] = cue; return cue
E = lambda t, w=None, **k: {"type": t, **({"word": w} if w is not None else {"at": 0}), **k}
def props(*items): return {"type": "props", "items": [dict(i) for i in items]}
def steam(x, y, z, n=14, color="#ffffff", spread=0.8, size=1.2, op=0.3, rise=2.2): return {"type": "steam", "pos": [x, y, z], "count": n, "spread": spread, "rise": rise, "size": size, "period": 40, "color": color, "opacity": op}

# props on the pirate deck
def COUNTERV():
    x, z = COUNTER
    return [props(dict(shape="box", pos=[x, 1.25, z], size=[2.4, 2.5, 5.0], color="#6a4a30"), dict(shape="box", pos=[x, 2.56, z], size=[2.7, 0.14, 5.3], color="#3e2818")),
            {"type": "espressoMachine", "pos": [x + 0.1, 2.63, z - 0.8], "yaw": -90, "scale": 0.55, "steam": -10 if False else 10 ** 6},
            {"type": "cupStack", "pos": [x - 0.2, 2.63, z + 1.6], "scale": 0.6, "count": 7}]
def MACHINE(**k): x, z = COUNTER; return {"type": "espressoMachine", "pos": [x + 0.1, 2.63, z - 0.8], "yaw": -90, "scale": 0.55, **k}
def SACK(x=2.6, z=9.6, **k): return {"type": "beanSack", "pos": [x, 0, z], "yaw": 30, **k}
def CUPS(x, z, y=0, n=8, lids=0, scale=1.0, per=6): return {"type": "cupStack", "pos": [x, y, z], "count": n, "lids": lids, "scale": scale, "perRow": per}
def CANNON(f0=None, beans=False, **k):
    c = {"type": "cannon", "pos": [HERO_CANNON[0], 0, HERO_CANNON[1]], "yaw": -90, **k}
    if f0 is not None: c["f0"] = f0
    if beans: c["beans"] = True
    return c
def LATTE(x, y, z, scale=1.0, art="heart", yaw=0): return {"type": "latte", "pos": [x, y, z], "scale": scale, "art": art, "artYaw": yaw}
def FOG(z=-40, part=None, op=0.4, **k): d = {"type": "fogBank", "pos": [-60, -4, z], "size": [140, 16, 70], "count": 46, "opacity": op, "puff": 30, **k}; d.update({"part": part} if part is not None else {}); return d
def NAVY(pos, yaw=90, **k): return {"type": "galleon", "navy": True, "flag": "navy", "pos": list(pos), "yaw": yaw, **k}
def PIRATE_SHIP(pos=(0, 0, 0), yaw=0, **k): return {"type": "galleon", "pos": list(pos), "yaw": yaw, "plank": PLANK, **k}
CREW = ["pirate1", "pirate2", "pirate3", "pirate4"]

def S(id, cue, scene, actors, camera, vfx=(), sound=None, sfx=(), **over):
    for i, a in enumerate(actors):
        if a.get("talk") is False: del a["talk"]
        elif "talk" not in a and i == 0 and a["character"] == "me" and a["faces"][0]["v"] in TALKERS: a["talk"] = True
    base = json.loads(json.dumps(SCENES[scene]))
    t0 = round(W[cue]["t"], 2) if isinstance(cue, int) else 0
    base["setParams"] = {**base.get("setParams", {}), "t0": t0}
    s = {"id": f"{len(shots) + 1:02d}_{id}", "cue": cue, **base, "actors": actors, "camera": camera}
    vx = []
    for x in vfx:
        x = dict(x)
        if x["type"] in ("galleon", "sharkFins", "ocean") and "t0" not in x: x["t0"] = t0
        vx.append(x)
    if vx: s["vfx"] = vx
    if sound: s["sound"] = sound
    for k, v in over.items():
        if isinstance(v, dict) and isinstance(s.get(k), dict): s[k] = {**s[k], **v}
        else: s[k] = v
    sfx = list(sfx)
    if scene not in ("cafe",) and not any(x["type"] == "waves" for x in sfx):   # the sea never stops under the ship
        sfx.append(E("waves", dur="shot", gain=-17))
    out = [x for x in sfx if os.path.exists(os.path.join(HERE, "..", "..", "sfx", x["type"] + ".wav"))]
    if out: s["sfx"] = out
    shots.append(s)

ME_PL = (-11.0, 4.0)          # me out on the plank
ON_PLANK = dict(rise=[{"f": 0, "v": PY}], contactShadow=0)
GUARD = lambda ch, x, z, yaw=-90, face="grittedAngry", **k: A(ch, x, z, yaw, face, prop="cutlass", clips=[("pointForward", AT(0))], talk=False, **k)

# ================================================================ HOOK (0-13): the plank, the sharks, the cup, the latte
S("plank", at(0), "plank", [A("me", *ME_PL, -60, "hollowShock", faces=[(4, "scream")], prop="coffeeCup", clips=[("balance", AT(0))], talk=False, **ON_PLANK),
                             GUARD("pirate2", -5.0, 3.2, -80), GUARD("pirate1", -4.6, 5.4, -100, "angryTalk")],
  cam([-9.5, 4.2, 4], [-19, 1.0, 16], push=0.42, fov=50, shake=SWAY()), vfx=[SHARKS()],
  sfx=[E("wave_crash"), E("sword_draw", 2), E("whoosh_air"), E("seagulls", dur="shot", gain=-14)])
S("sharks", at(6), "plank", [A("me", *ME_PL, -60, "scream", prop="coffeeCup", clips=[("balance", AT(0))], talk=False, **ON_PLANK)],
  move([-17, -5, 4.0], [-9.5, 6.5, 10.5], [-10.5, 5.0, 9.5], fov=52, target2=[-17.5, -5, 3.0]), vfx=[SHARKS(speed=0.03, scale=2.2)],
  sfx=[E("whoosh_short"), E("splash", 7, gain=-8), E("riser_fear", 6, gain=-10)])
S("crushed", at(9), "deck", [A("captain", -2, 2, 60, "angryTalk", faces=[(11, "grittedAngry")], prop="crushedCup", clips=[("raiseRight", AT(0))], talk=False),
                             A("pirate3", -5.5, -1, 40, "angryFrown", talk=False)],
  close(-2, 2, side=3.0, dist=7.8, push=0.08, shake=IMPACT(L(11))), sfx=[E("crunch"), E("pop_c", 11)])
S("latte", at(12), "deck", [], move([0, 1.0, 6], [0.9, 4.6, 8.8], [0.3, 3.2, 7.3], fov=40, target2=[0, 1.05, 6]),
  vfx=[LATTE(0, 0, 6, scale=0.9, yaw=-20), props(dict(shape="cyl", pos=[0, -0.05, 6], size=[2.4, 0.1], color="#5a3e28"))],
  sfx=[E("pop_soft_in"), E("pour", 12, gain=-6)])

# ================================================================ 1. the café and the blast (14-35)
CAFE_PROPS = lambda **mk: [props(dict(shape="box", pos=[0, 1.5, -6.3], size=[12, 3.0, 2.4], color="#3a2a20"), dict(shape="box", pos=[0, 3.06, -6.3], size=[12.2, 0.12, 2.6], color="#e8e2d8"),
                                 dict(shape="box", pos=[-3, 7.0, -7.85], size=[6.5, 2.6, 0.2], color="#1e1e20"), dict(shape="box", pos=[4.2, 6.6, -7.85], size=[3, 2, 0.2], color="#c89a5a"),
                                 dict(shape="cyl", pos=[-3.5, 8.6, -3], size=[0.5, 0.7], color="#ffd890", glow=1.6), dict(shape="cyl", pos=[2.5, 8.6, -3], size=[0.5, 0.7], color="#ffd890", glow=1.6),
                                 dict(shape="box", pos=[-9, 1.6, 0], size=[2.4, 0.15, 2.4], color="#6a4a30"), dict(shape="cyl", pos=[-9, 0.8, 0], size=[0.12, 1.6], color="#2a2420")),
                           {"type": "espressoMachine", "pos": [-1.5, 3.12, -6.6], "scale": 0.75, **mk}, CUPS(2.2, -6.8, 3.12, n=9, lids=3, scale=0.7), SACK(4.6, -5.8, scale=0.0001)]
S("barista", at(14), "cafe", [A("me", 1.0, -3.2, -10, "bigHappy", faces=[(18, "smug")], prop="coffeeCup", clips=[("holdOut", 17)])],
  med(1.0, -3.2, side=1.6, dist=12, push=P, whip=-8), vfx=CAFE_PROPS(), sound="whoosh", sfx=[E("transition"), E("whoosh_short"), E("cafe_amb", dur="shot", gain=-14), E("pop_b", 18)])
S("steamed", at(23), "cafe", [A("me", -0.2, -4.4, 180, "smug", faces=[(27, "nervous")], clips=[("reachForward", 25)], talk=False)],
  cam([-0.6, 4.3, -4.9], [4.2, 6.1, -7.5], push=0.08, fov=50), vfx=[v for v in CAFE_PROPS(steam=L(25)) if v.get("type") != "cupStack"], sfx=[E("hiss", 25, gain=-4), E("click", 24)])
S("sohard", at(28), "cafe", [A("me", -0.2, -4.0, 25, "nervous", faces=[(29, "scream")], clips=[("tremble", 28)])],
  close(-0.2, -4.0, side=-2.2, dist=7.6, push=0.06, shake=TREMBLE(L(29), 30)), vfx=CAFE_PROPS(steam=-10, blast=L(29) + 6), sfx=[E("hiss", 28), E("riser", 30, lead=0.9, gain=-6)])
S("blasted", at(30), "cafe", [A("me", 0.4, -3.0, 20, "scream", clips=[("armsUp", 30)], path=[{"f": 0, "pos": [0.4, -3.0]}, {"f": 12, "pos": [2.4, 1.0]}], rise=[{"f": 0, "v": 0}, {"f": 6, "v": 2.4}, {"f": 12, "v": 1.6}])],
  med(0.6, -1.5, side=3.5, dist=14, h=6.0, ty=5.6, push=0.3, shake=IMPACT(0)), vfx=CAFE_PROPS(steam=-10, blast=-20) + [{"type": "timeflash", "pos": [1.5, 4, -1], "f0": 14, "size": 8, "dur": 6}],
  sound="hit", sfx=[E("riser_burst", 30, lead=0.4), E("hit_low", 31)])
S("300", at(33), "sea", [], move([0, 9, 0], [-40, 60, 70], [-46, 22, 62], fov=46, target2=[0, 10, 0], ease="easeOutCubic"),
  vfx=[PIRATE_SHIP(), {"type": "timeflash", "pos": [-30, 45, 40], "f0": -2, "size": 8, "dur": 8}], sound="whoosh",
  sfx=[E("transition"), E("whoosh_air"), E("waves", dur="shot", gain=-10), E("seagulls", 34, gain=-12)])

# ================================================================ 2. crash landing with the kit (36-55)
LAND = (0.5, 4.0)
S("crashed", at(36), "deck", [A("me", *LAND, -30, "hollowShock", faces=[(40, "blank")], clips=[("sitLanded", 37)], rise=[{"f": 0, "v": 9}, {"f": 6, "v": 0}], talk=False),
                              A("pirate1", -3.5, -2.5, 30, "hollowShock", talk=False), A("pirate4", 4.0, -1.0, -40, "hollowShock", talk=False)],
  med(0.5, 3.0, side=-3.0, dist=14, h=5.2, push=P, shake=IMPACT(L(37))), vfx=[{"type": "timeflash", "pos": [0.5, 7, 4], "f0": -3, "size": 6, "dur": 6}, steam(0.5, 0.3, 4, 16, "#ffffff", 3, 3, 0.4, 2)],
  sound="hit", sfx=[E("hit_low", 37), E("wood_creak", 38, gain=-6), E("waves", dur="shot", gain=-14)])
S("machine", at(42), "deck", [A("me", 0.5, 4.0, 60, "blank", clips=[("sitLanded", AT(0))], talk=False)],
  cam([3.4, 1.4, 5.8], [-1.0, 3.6, 10.5], push=0.25, fov=46),
  vfx=[{"type": "espressoMachine", "pos": [3.4, 0, 5.6], "yaw": -60, "scale": 0.7, "steam": -10}, {"type": "timeflash", "pos": [3.4, 2, 5.6], "f0": -4, "size": 4.5, "dur": 5}],
  sound="hit", sfx=[E("metal_crash", gain=-4), E("hiss", 44, gain=-8)])
S("sack", at(46), "deck", [], cam([2.0, 1.0, 9.6], [3.8, 3.4, 14.6], push=0.25, fov=44),
  vfx=[SACK(2.0, 9.6, spill=True), {"type": "beans", "mode": "blast", "count": 90, "from": [2.0, 3.5, 9.6], "dir": [0.3, -0.2, 0.4], "speed": 0.25, "spread": 1.0, "ground": 0, "f0": -6, "size": 0.13}],
  sfx=[E("rocks_drop", 47, gain=-8), E("pop_c", 49)])
S("cups", at(50), "deck", [], cam([-1.6, 1.2, 9.0], [1.2, 2.8, 13.2], push=0.25, fov=44),
  vfx=[CUPS(-2.4, 9.0, n=12, lids=0, scale=0.9), CUPS(-0.4, 8.4, n=1, lids=4, scale=0.8, per=4), {"type": "timeflash", "pos": [-1.6, 2, 9], "f0": -7, "size": 2, "dur": 5}],
  sfx=[E("paper", 52), E("pop_b", 54)])

# ================================================================ 3. treasure and gold teeth (56-69)
SACKD = (0.6, 6.4)
S("treasure", at(56), "deck", [A("pirate1", -1.2, 4.4, 40, "smug", faces=[(62, "bigHappy")], clips=[("reachForward", 60)], talk=False), A("pirate2", 2.6, 4.6, -40, "smug", faces=[(62, "laugh")], talk=False),
                               A("pirate3", 0.6, 2.4, 0, "bigHappy", talk=False)],
  med(0.6, 5.4, side=4.0, dist=12.5, h=6.4, ty=3.2, push=P), vfx=[SACK(*SACKD, spill=True)], sfx=[E("money", 62), E("crowd_murmur", dur="shot", gain=-12)])
S("teeth", at(63), "deck", [A("pirate2", 1.0, 4.4, -20, "smug", faces=[(64, "grittedAngry"), (67, "scream")], clips=[("drink", 63)], talk=False)],
  close(1.0, 4.4, side=-1.6, dist=7.4, push=0.06, shake=IMPACT(L(64))), vfx=[SACK(*SACKD)], sfx=[E("crunch", 64), E("ice_crack", 66, gain=-4), E("pop", 67)])

# ================================================================ 4. the espresso, the eye, the mast (70-91)
CAP = (-0.8, 2.6)
S("espresso", at(70), "deck", [A("me", 3.0, 5.2, -140, "smug", faces=[(73, "happyArcs")], clips=[("reachForward", 72)])] + [],
  cam([3.8, 3.8, 5.0], [-2.6, 5.6, -0.6], push=0.14, fov=44), vfx=COUNTERV()[:1] + [MACHINE(steam=L(72))] + COUNTERV()[2:], sfx=[E("hiss", 72, gain=-4), E("pour", 74, gain=-6)])
S("served", at(75), "deck", [A("captain", *CAP, 60, "angryFrown", faces=[(77, "smug")], prop="espressoCup", clips=[("holdOut", 75), ("drink", 77)], talk=False), A("me", 3.2, -0.6, -70, "nervous", talk=False)],
  cam([-0.8, 4.6, 2.6], [3.6, 5.2, 9.6], push=0.1, fov=44), sfx=[E("pop_soft", 75), E("slurp", 77, gain=-4)])
S("eye", at(78), "deck", [A("captain", *CAP, 30, "blank", faces=[(79, "hollowShock"), (AT(6), "blank"), (AT(10), "hollowShock"), (AT(14), "blank"), (AT(18), "hollowShock"), (AT(24), "blank"), (AT(28), "hollowShock")], prop="espressoCup", talk=False)],
  cam([-0.8, 5.1, 2.6], [0.9, 5.2, 7.2], push=0.05, fov=40, shake=TREMBLE(L(79), 30)), sfx=[E("click", 79), E("click", 80), E("pop_soft", 80)])
S("suddenly", at(81), "deck", [A("captain", *CAP, 30, "scream", prop="espressoCup", clips=[("armsUp", 81)], talk=False), A("pirate1", -5.5, -1.5, 40, "hollowShock", talk=False)],
  med(-0.8, 2.6, side=2.0, dist=13, push=0.45, whip=6, shake=RUMBLE(0, 20)), sound="whoosh", sfx=[E("whoosh_air", 81), E("riser", 82, lead=0.8, gain=-6)])
CLIMB = (0.9, 0.55)
# up the starboard shrouds, facing inboard, so the deck camera sees his face as he climbs
S("climbed", at(82), "mast", [A("captain", 8.1, -1.0, -90, "scream", clips=[("climb", 82)], path=[{"f": 0, "pos": [8.1, -1.0]}, {"f": L(89), "pos": [5.0, -1.0]}],
                               rise=[{"f": 0, "v": 1.6}, {"f": L(89), "v": 10.5}], contactShadow=0, talk=False)],
  move([7.4, 4.6, -1.0], [1.6, 3.4, 5.4], [2.2, 9.6, 5.0], fov=52, target2=[5.0, 14.4, -1.0], ease="linear"), sound="whoosh",
  sfx=[E("whoosh_quick", 83), E("wood_creak", 85, gain=-6), E("whoosh_quick", 87)])
TOP = dict(rise=[{"f": 0, "v": 22.15}], contactShadow=0)
S("more", at(89), "mast", [A("captain", 0.9, -1.9, 160, "scream", faces=[(91, "angryTalk")], prop="espressoCup", clips=[("raiseRight", 90)], talk=[90, 91], **TOP)],
  cam([0.9, 25.6, -1.9], [4.5, 21.5, -12.5], push=0.12, fov=46, shake=IMPACT(L(91))), sfx=[E("scream", 90, gain=-6), E("seagulls", 89, gain=-10), E("pop_b", 91)])

# ================================================================ 5. a hundred lattes (92-118)
QUEUE = lambda: [A("pirate1", 0.5, 7.4, 90, "bigHappy", prop="coffeeCup", clips=[("raiseRight", AT(4))], talk=False), A("pirate2", -1.8, 7.0, 80, "smug", talk=False),
                 A("pirate3", -4.0, 7.8, 90, "bigHappy", talk=False), A("pirate4", -5.4, 6.4, 70, "dotSmile", talk=False)]
S("lunch", at(92), "deck", [A("me", 3.1, 7.4, -90, "bigHappy", prop="coffeeCup", clips=[("holdOut", 93)])] + QUEUE(),
  cam([-1.6, 4.2, 7.2], [7.4, 5.8, 11.2], push=0.22, fov=50), vfx=COUNTERV() + [SACK(2.4, 10.4)], sound="whoosh", sfx=[E("whoosh_short"), E("clock_tick", dur="shot", gain=-10), E("crowd_murmur", dur="shot", gain=-12)])
S("everyone", at(94), "deck", [A(c, x, z, y, f, prop="coffeeCup", clips=[("raiseRight", AT(k * 3))], talk=False) for k, (c, x, z, y, f) in enumerate([("pirate1", -1.0, 5.0, 20, "bigHappy"), ("pirate2", 1.8, 4.2, -10, "laugh"), ("pirate3", -3.4, 3.0, 30, "smug"), ("pirate4", 3.6, 2.6, -30, "bigHappy"), ("captain", 0.4, 1.8, 0, "scream")])],
  med(0.2, 3.6, side=1.0, dist=14.5, h=6.0, ty=4.2, push=P), sfx=[E("crowd_cheer", 95, dur="shot", gain=-8), E("pop_b", 96), E("pop_c", 97)])
S("hundred", at(98), "deck", [A("me", 3.1, 6.4, -110, "nervous", faces=[(102, "laugh")], prop="latteCup", clips=[("holdOut", 99)])],
  cam([3.4, 4.0, 6.8], [-3.6, 5.6, 9.8], push=0.12, fov=46),
  vfx=COUNTERV()[:2] + [CUPS(4.0, 8.0, 2.63, n=1, lids=18, scale=0.62, per=6), CUPS(0.8, 9.6, 0, n=1, lids=24, scale=0.9, per=6)], sfx=[E("pop_c", 100), E("pop", 101), E("pop_b", 102), E("money", 103, gain=-6)])
S("scrubbed", at(104), "deck", [A("pirate1", -1.6, 2.0, 70, "bigHappy", clips=[("scrub", 104)], prop="mop", talk=False), A("pirate2", 2.2, 0.4, -60, "laugh", clips=[("scrub", AT(5))], prop="mop", talk=False),
                                A("pirate3", -0.2, -3.0, 20, "happyArcs", clips=[("scrub", AT(2))], prop="mop", talk=False)],
  cam([0, 1.8, 0], [4.8, 10.5, 10.5], push=0.3, fov=48), vfx=[steam(-1.6, 0.1, 2.6, 10, "#ffffff", 1.5, 1.5, 0.25, 1)], sfx=[E("scrub_brush", 105, dur="shot", gain=-6), E("whoosh_quick", 106)])
# two pirates up the fore shrouds, one above the other, the billowing foresail behind them
S("sails", at(109), "mast", [A("pirate4", 5.2, 13.6, -90, "bigHappy", clips=[("climb", 109)], path=[{"f": 0, "pos": [5.2, 13.6]}, {"f": 40, "pos": [4.5, 13.6]}], rise=[{"f": 0, "v": 7.2}, {"f": 40, "v": 8.8}], contactShadow=0, talk=False),
                             A("pirate3", 6.6, 11.4, -90, "laugh", clips=[("climb", AT(4))], path=[{"f": 0, "pos": [6.6, 11.4]}, {"f": 40, "pos": [5.9, 11.4]}], rise=[{"f": 0, "v": 2.6}, {"f": 40, "v": 4.2}], contactShadow=0, talk=False)],
  move([5.6, 8.4, 12.2], [0.0, 7.6, 3.8], [0.4, 8.6, 5.0], fov=50, target2=[5.2, 9.6, 12.2]), sfx=[E("sail_flap", 110, gain=-4), E("wood_creak", 111, gain=-8)])
LAMPS = {"type": "lanterns", "pts": [[-4.6, 5.5, 0.5], [4.6, 5.5, 3.5], [-4.0, 5.2, 8.5], [3.8, 5.0, -6.0]], "power": 80, "range": 16}
S("danced", at(112), "night", [A(c, x, z, y, f, clips=[("dance", AT(k * 4))], talk=False) for k, (c, x, z, y, f) in enumerate([("pirate1", -2.2, 3.0, 30, "laugh"), ("pirate2", 1.8, 4.0, -30, "bigHappy"), ("pirate3", -0.2, 0.8, 0, "happyArcs"), ("pirate4", 3.6, 1.0, -40, "laugh"), ("captain", -3.8, 0.4, 40, "scream")])],
  med(0, 2.4, side=-2.0, dist=15, h=6.2, ty=4.0, push=P), vfx=[LAMPS], sound="whoosh", sfx=[E("transition"), E("shanty", dur="shot", gain=-8), E("crowd_cheer", 113, gain=-10)])
S("three", at(115), "night", [A("captain", 0.2, 3.0, 10, "scream", faces=[(117, "laugh")], prop="espressoCup", clips=[("dance", 115)], talk=False), A("pirate2", 3.0, 0.4, -30, "laugh", clips=[("dance", AT(3))], talk=False)],
  close(0.2, 3.0, side=2.2, dist=8.4, push=0.07), vfx=[LAMPS, {"type": "props", "items": [{"shape": "cyl", "pos": [-30, 60, -160], "size": [5, 0.2], "color": "#f4f2e8", "glow": 2.2, "rotX": 80}]}],
  sfx=[E("clock_tick", 115, gain=-8), E("shanty", dur="shot", gain=-10)])

# ================================================================ 6. no sleep, the blame, the plank (119-141)
S("noslept", at(119), "deck", [A(c, x, z, y, "hollowShock", faces=[(121, "blank")], clips=[("tremble", AT(k * 2))], talk=False) for k, (c, x, z, y) in enumerate([("pirate1", -2.4, 3.4, 20), ("pirate3", 0.6, 4.2, 0), ("pirate4", 3.2, 2.6, -25), ("pirate2", -0.8, 0.6, 10)])],
  med(0.4, 3.2, side=0.8, dist=14, h=5.4, push=P, shake=TREMBLE(0, 60)), sfx=[E("clock_tick", dur="shot", gain=-6), E("crowd_murmur", dur="shot", gain=-16)])
S("blamed", at(124), "deck", [A("captain", -1.6, 1.6, 20, "angryFrown", faces=[(127, "angryTalk")], prop="cutlass", clips=[("pointForward", 127)], talk=False), A("me", 2.8, 7.4, 200, "nervous", talk=False)],
  cam([-1.6, 4.7, 1.6], [0.4, 5.3, 9.6], push=0.12, fov=44, shake=IMPACT(L(127))), sfx=[E("sword_draw", 127), E("pop_c", 128)])
S("walk", at(129), "deck", [A("captain", -1.6, 1.6, 20, "angryTalk", faces=[(132, "grittedAngry")], prop="cutlass", clips=[("raiseRight", AT(0))], talk=[129, 133])],
  close(-1.6, 1.6, side=-3.2, dist=7.6, push=0.08, shake=IMPACT(L(131))), sfx=[E("pop_b", 131), E("pop_c", 133)])
S("growled", at(134), "plank", [A("me", -7.2, 4.0, -90, "worried", faces=[(135, "nervous")], clips=[("balance", AT(0))], path=[{"f": 0, "pos": [-6.8, 4.0]}, {"f": 30, "pos": [-9.0, 4.0]}], talk=False, **ON_PLANK),
                                GUARD("captain", -3.4, 4.0, -90, "angryTalk"), GUARD("pirate2", -3.0, 2.0, -80)],
  cam([-6.5, 4.2, 4.0], [-2.0, 5.8, 14.0], push=0.12, fov=50), vfx=[SHARKS()], sfx=[E("growl", 135, gain=-4), E("wood_creak", 134, gain=-6)])
S("here", at(136), "plank", [A("me", *ME_PL, -60, "deadpan", faces=[(139, "worried")], prop="coffeeCup", clips=[("balance", AT(0))], talk=False, **ON_PLANK),
                             GUARD("pirate2", -5.0, 3.2, -80), GUARD("pirate1", -4.6, 5.4, -100, "angryTalk")],
  cam([-9.5, 4.2, 4], [-23, 2.0, 18], push=0.35, fov=48, shake=SWAY()), vfx=[SHARKS()], sfx=[E("camera_shutter", 141, gain=-4), E("waves", dur="shot", gain=-12)])

# ================================================================ 7. the navy out of the fog (142-161)
FOGV = lambda part=None: [FOG(-10, part=part, op=0.42), NAVY([-95, 0, -6], 100, path=[{"f": 0, "pos": [-110, -10]}, {"f": 90, "pos": [-70, -2]}], bob=0.6)]
S("then", at(142), "fogdeck", [A("pirate1", -5.0, 2.0, -110, "worried", talk=False), A("pirate3", -5.2, -2.5, -90, "blank", talk=False)],
  cam([-40, 6, -4], [4.0, 5.2, 9.0], push=0.12, fov=40), vfx=FOGV(), sound="whoosh", sfx=[E("transition"), E("fog_horn", 144), E("riser_fear", 142, gain=-8)])
S("burst", at(146), "fogsea", [], move([0, 12, 0], [55, 3, 42], [48, 4, 34], fov=50, target2=[0, 14, 0], shake=RUMBLE(L(147), 30)),
  vfx=[NAVY([0, 0, -20], 40, path=[{"f": 0, "pos": [-12, -34]}, {"f": 50, "pos": [6, -8]}]), FOG(-10, part=0, op=0.38, pos=[0, -4, -10])], sound="hit", sfx=[E("wave_crash", 147), E("riser_burst", 147, lead=0.6), E("wood_creak", 149, gain=-6)])
S("shook", at(151), "fogdeck", [A("pirate1", -3.0, -6.0, -90, "hollowShock", faces=[(154, "worried")], clips=[("tremble", 152)], talk=False)],
  cam([-3.0, 4.3, -6.0], [-9.5, 4.6, -3.8], push=0.08, fov=46, shake=TREMBLE(0, 40)), vfx=[], sfx=[E("chain_rattle", 153, gain=-6)])
S("cannon", at(155), "fogdeck", [A("pirate3", -2.3, -1.4, -60, "worried", faces=[(160, "hollowShock")], clips=[("tremble", 155)], prop="mop", talk=False)],
  cam([-4.4, 1.8, 0.0], [-0.4, 3.0, 5.0], push=0.15, fov=44), vfx=[CANNON(f0=10 ** 6), FOG(-10, op=0.3)], sfx=[E("click", 158), E("click", 160), E("fizzle", 161, gain=-4)])

# ================================================================ 8. beans in the cannon, boom (162-179)
S("naturally", at(162), "plank", [A("me", *ME_PL, -120, "smug", faces=[(163, "happyArcs")], talk=False, **ON_PLANK)],
  close(-11.0, 4.0, side=-2.2, dist=-7.8, y=PY, push=0.06), vfx=[SHARKS()], sfx=[E("pop_soft_in"), E("click", 163)])
S("ran", at(164), "plank", [A("me", -11.0, 4.0, None, "grittedAngry", clips=[("runLeaning", 164)], path=[{"f": 0, "pos": [-11.0, 4.0]}, {"f": 18, "pos": [-6.6, 4.0]}, {"f": 26, "pos": [-3.6, 3.0]}],
                             rise=[{"f": 0, "v": PY}, {"f": 18, "v": PY}, {"f": 22, "v": 2.6}, {"f": 26, "v": 0}], contactShadow=0, talk=False)],
  move([-7, 3.5, 4], [-10, 5.5, 15], [-5, 5.0, 14], fov=50, target2=[-3.5, 3.0, 3]), sound="whoosh", sfx=[E("whoosh_air", 164), E("wood_creak", 165, gain=-6), E("hit_low", 168, gain=-8)])
S("loaded", at(170), "deck", [A("me", -2.6, 1.4, -100, "grittedAngry", faces=[(175, "smug")], prop="beanBag", clips=[("hug", 170)], talk=False)],
  cam([-3.4, 2.8, 0.8], [-6.4, 4.6, 7.0], push=0.15, fov=46), vfx=[CANNON(f0=10 ** 6), {"type": "beans", "mode": "blast", "count": 160, "from": [-3.0, 2.3, 0.3], "dir": [-1, -0.6, 0], "speed": 0.18, "spread": 0.4, "ground": 1.25, "f0": L(173), "over": 25, "size": 0.12}],
  sfx=[E("beans_pour", 172), E("pop_c", 176)])
S("boom", at(179), "deck", [A("me", 1.2, -3.0, -110, "scream", clips=[("armsUp", 179)], talk=False)],
  cam([-14, 3.6, -2.0], [1.8, 4.4, 4.4], push=0.08, fov=52, shake=IMPACT(2)), vfx=[CANNON(f0=8, beans=True, beanCount=600, speed=1.8, lift=0.25)],
  sound="hit", sfx=[E("cannon_boom", 179), E("hit_low", 179)])

# ================================================================ 9. marbles on the navy deck (180-194)
SAILORS = lambda faces="hollowShock", clips=(), slip=None: [A(c, x, z, y, faces, clips=list(clips) + ([("slip", AT(slip + k * 3))] if slip is not None else []), talk=False)
                                                          for k, (c, x, z, y) in enumerate([("sailor", -2.2, 4.4, 20), ("sailor2", 1.8, 2.4, -20), ("officer", -0.4, -0.6, 0), ("sailor3", 2.6, 6.6, -40)])]
BEANRAIN = lambda f0=-10, over=40, n=700: {"type": "beans", "mode": "rain", "count": n, "area": [-6, -6, 6, 10], "top": 18, "ground": 0, "f0": f0, "over": over, "size": 0.16, "gravity": 0.04}
S("rained", at(180), "navy", SAILORS("hollowShock", clips=[("armsUp", 181)]), med(0.4, 3.0, side=2.0, dist=15, h=6.5, ty=4.6, push=P), vfx=[BEANRAIN(-12)],
  sound="whoosh", sfx=[E("transition"), E("beans_rain", 180, dur="shot"), E("crowd_gasp", 182, gain=-6)])
S("marbles", at(185), "navy", [], cam([0.2, 0.3, 4.6], [1.8, 1.4, 8.6], push=0.12, fov=40), vfx=[BEANRAIN(-40, 50, 600), {"type": "beans", "mode": "scatter", "count": 300, "pos": [0, 0, 4.5], "radius": 4, "ground": 0, "size": 0.16}],
  sfx=[E("beans_rain", 185, dur="shot", gain=-4), E("pop_soft", 186)])
S("slipped", at(187), "navy", SAILORS("hollowShock", slip=1)[:3], med(0.2, 2.8, side=-2.6, dist=14, h=7.0, ty=2.4, push=0.22),
  vfx=[{"type": "beans", "mode": "scatter", "count": 900, "pos": [0, 0, 3], "radius": 7, "ground": 0, "size": 0.16}], sfx=[E("slip_whoosh", 187), E("crowd_panic", 189, dur="shot", gain=-10), E("hit_low", 191, gain=-6)])
FALL = lambda ch, x, z0, f0, yaw=0: A(ch, x, z0, yaw, "scream", clips=[("slip", AT(f0))], path=[{"f": f0, "pos": [x, z0]}, {"f": f0 + 26, "pos": [x + 0.5, z0 + 5.5]}], rise=[{"f": f0, "v": 2.2}, {"f": f0 + 8, "v": 4.0}, {"f": f0 + 26, "v": -6.0}], contactShadow=0, talk=False)
S("sea", at(191), "navysea", [FALL("sailor", -6, 7.6, 0, 180), FALL("sailor2", 1, 7.6, 7, 160), FALL("officer", 7, 7.6, 14, 200)],
  cam([0, 0.5, 6], [4, 3.0, 34], push=0.22, fov=46), vfx=[NAVY([0, 0, 0], 90, bob=0.25)] + [{"type": "splash", "pos": [x + 0.5, -5, 13.1], "f0": f, "size": 1.3} for x, f in [(-6, 26), (1, 33), (7, 40)]],
  sfx=[E("scream", 191, gain=-8), E("splash", 192), E("splash", 193), E("splash", 194)])

# ================================================================ 10. breakfast, first mate, the flag (195-220)
S("stared", at(195), "deck", [A("captain", -0.6, 2.2, 30, "hollowShock", faces=[(198, "blank")], talk=False)], close(-0.6, 2.2, side=1.8, dist=8.2, push=0.06), sfx=[E("pop_soft_in", 197), E("waves", dur="shot", gain=-14)])
S("breakfast", at(200), "deck", [A("captain", -0.6, 2.2, 30, "eyesClosedTalk", faces=[(202, "mouthSmall"), (204, "dotSmile")], talk=[200, 204]), A("me", 3.6, -2.2, 210, "smug", talk=False)],
  cam([-0.6, 4.8, 2.2], [-3.4, 5.4, 9.8], push=0.07, fov=44), sfx=[E("pop_b", 204)])
S("whispered", at(205), "deck", [A("captain", -0.6, 2.2, 60, "smug", talk=False), A("pirate1", 2.4, 0.6, -40, "hollowShock", faces=[(206, "bigHappy")], talk=False), A("pirate3", 0.8, -1.4, -15, "blank", faces=[(206, "laugh")], talk=False)],
  med(0.6, 1.0, side=-3.0, dist=9.5, h=5.2, ty=4.2, push=P), sfx=[E("crowd_laugh", 206, gain=-8)])
S("firstmate", at(207), "deck", [A("me", 0.6, 3.0, 10, "bigHappy", faces=[(211, "laugh")], prop="cutlass", clips=[("raiseRight", 209)], talk=False),
                                A("captain", -2.6, 1.6, 40, "bigHappy", clips=[("cheerLoop", 210)], talk=False), A("pirate2", 3.2, 1.2, -40, "laugh", clips=[("cheerLoop", 209)], talk=False),
                                A("pirate4", -0.6, -1.4, 10, "bigHappy", clips=[("cheerLoop", 211)], talk=False)],
  med(0.4, 2.2, side=1.5, dist=14, h=5.8, ty=4.6, push=P), sound="whoosh", sfx=[E("crowd_cheer", 209, dur="shot", gain=-6), E("fanfare", 211, gain=-6)])
S("flag", at(213), "end", [], move([0, 37.5, -1], [-14, 33, 12], [-10, 35, 9], fov=40, target2=[2.4, 39, -1]), sfx=[E("sail_flap", 214), E("bell_pop", 217)])

# ================================================================ 11. sharks, no sleep, the loop (221-243)
S("leftovers", at(221), "endsea", [], move([0, 2, -10], [40, 14, -70], [34, 12, -60], fov=46, target2=[0, 4, -18]),
  vfx=[PIRATE_SHIP(flag="cup", path=[{"f": 0, "pos": [0, 0]}, {"f": 80, "pos": [0, 8]}]), {"type": "sharkFins", "centre": [0, -40], "radius": 5, "count": 4, "y": -5, "speed": 0.01, "scale": 1.6},
       {"type": "beans", "mode": "scatter", "count": 150, "pos": [0, 0, -38], "radius": 6, "ground": -4.9, "size": 0.2}], sound="whoosh", sfx=[E("transition"), E("waves", dur="shot", gain=-8), E("seagulls", 222, gain=-10)])
WHEEL = (0, -24.4)
S("hasnt", at(229), "end", [A("captain", WHEEL[0], WHEEL[1] + 0.2, 0, "hollowShock", faces=[(232, "blank"), (234, "hollowShock")], prop="espressoCup", clips=[("tremble", AT(0))], rise=[{"f": 0, "v": 3.4}], talk=False)],
  cam([0, 8.0, -24.2], [4.2, 8.8, -16.8], push=0.06, fov=44, shake=TREMBLE(0, 60)), sfx=[E("clock_tick", 229, gain=-8), E("pop_soft", 232)])
S("shop", at(235), "end", [A("me", 3.1, 7.4, -90, "bigHappy", faces=[(239, "laugh")], prop="latteCup", clips=[("holdOut", 236)])] + QUEUE() + [A("captain", -6.8, 7.0, 90, "hollowShock", prop="espressoCup", talk=False)],
  move([-1.6, 4.2, 7.2], [7.0, 5.8, 10.8], [12.0, 10.0, 20.0], fov=50, ease="easeInQuad", target2=[-2.0, 6.0, 6.0]),
  vfx=COUNTERV() + [SACK(2.4, 10.4)], sound="whoosh", sfx=[E("riser", 241, lead=0.9, gain=-4), E("crowd_murmur", dur="shot", gain=-12)])

# two faces per actor in longer shots, so nobody holds one look
for i, s in enumerate(shots):
    nxt = shots[i + 1]["cue"] if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/pirate-coffee.wav", "width": 1080, "height": 1920, "names": [], "sfx": [], "endHoldFrames": 2, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
