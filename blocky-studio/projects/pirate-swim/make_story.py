"""Writes story.json for 'I OPENED A SWIM SCHOOL FOR PIRATES'. 9:16 (1080x1920), ~41.6 s.
Hook: the narrator on the plank over circling sharks with a whistle; "...a swim school for" loops into "Pirates".
Bright sea and deck, a kids' pool at the start, sunset at the end. Ship, sea and helpers come from pirate-coffee.
usage: python3 projects/pirate-swim/make_story.py   (run from the studio folder)"""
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
POOL = {"width": 24, "depth": 16, "height": 10, "wall": "#f2f4f6", "wallDark": "#d8dee4", "mortar": "#dde3e8", "brickRows": 18, "tile": "#3aa0d8", "tileDark": "#2a80b8",
        "tileBand": [0, 3.2], "stoneBand": None, "floor": "#e8eef2", "floorDark": "#c8d2da", "ceiling": "#f4f6f8", "window": {"z": -1.5, "width": 7, "y0": 3, "y1": 8.6, "glow": 1.0, "sky": "#e8f4ff"}, "table": None, "chairs": []}
SCENES = {
    "pool":    dict(set="kitchen", setParams=POOL, look="INTERIOR_NEUTRAL", shadow={"focus": [0, 0, -3], "extent": 14}),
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
    if scene not in ("pool",) and not any(x["type"] == "waves" for x in sfx):   # the sea never stops under the ship
        sfx.append(E("waves", dur="shot", gain=-17))
    out = [x for x in sfx if os.path.exists(os.path.join(HERE, "..", "..", "sfx", x["type"] + ".wav"))]
    if out: s["sfx"] = out
    shots.append(s)

ME_PL = (-11.0, 4.0)          # me out on the plank
ON_PLANK = dict(rise=[{"f": 0, "v": PY}], contactShadow=0)
GUARD = lambda ch, x, z, yaw=-90, face="grittedAngry", **k: A(ch, x, z, yaw, face, prop="cutlass", clips=[("pointForward", AT(0))], talk=False, **k)

# ---------------------------------------------------------------- swim-school things
WATER = -6.8                         # rise for someone treading water (chest at the surface)
RING_Y = -4.5
SW = (14.0, 10.0)                    # the swimming spot off the starboard side
def RING(x, z, y=RING_Y, color="#ff5a1f", scale=1.0, bob=True): return {"type": "swimRing", "pos": [x, y, z], "color": color, "scale": scale, "bob": bob}
def SWIM(ch, x, z, yaw, face, faces=(), clips=(), rise=WATER, **k):
    return A(ch, x, z, yaw, face, faces, clips, rise=[{"f": 0, "v": rise}] if not isinstance(rise, list) else rise, contactShadow=0, **{"talk": False, **k})
FINS = lambda c=SW, r=8, n=4, **k: {"type": "sharkFins", "centre": list(c), "radius": r, "count": n, "y": -5, "scale": 1.6, **k}
AIR = lambda x, z, f0=0, n=40: {"type": "bubbles", "mode": "burst", "from": [x, -4.6, z], "speed": 0.18, "count": n, "size": 0.25, "f0": f0}
POOLW = [{"type": "poolEdge", "pos": [0, 0, -3], "width": 16, "depth": 9}]
WHISTLE = dict(prop="whistle")
GUARDW = lambda ch, x, z, yaw=-90, face="laugh", **k: A(ch, x, z, yaw, face, clips=[("pointForward", AT(0))], talk=False, **k)

# ================================================================ HOOK (0-9): the plank, the sharks
S("plank", at(0), "plank", [A("me", *ME_PL, -60, "scream", faces=[(5, "hollowShock")], clips=[("balance", AT(0))], talk=False, **WHISTLE, **ON_PLANK),
                             GUARDW("pirate2", -5.0, 3.2, -80), GUARDW("captain", -4.6, 5.4, -100, "laugh")],
  cam([-9.5, 4.2, 4], [-19, 1.0, 16], push=0.42, fov=50, shake=SWAY()), vfx=[SHARKS(count=4)],
  sound="hit", sfx=[E("wave_crash"), E("whoosh_air"), E("seagulls", dur="shot", gain=-14)])
S("sharks", at(4), "plank", [A("me", *ME_PL, -60, "scream", clips=[("balance", AT(0))], talk=False, **ON_PLANK)],
  move([-17, -5, 4.0], [-9.5, 6.5, 10.5], [-10.5, 5.0, 9.5], fov=52, target2=[-17.5, -5, 3.0]), vfx=[SHARKS(speed=0.03, scale=2.2, count=4)],
  sfx=[E("whoosh_short"), E("splash", 5, gain=-8), E("riser_fear", 4, gain=-10)])
S("lesson", at(7), "deck", [A("captain", -2, 2, 60, "laugh", faces=[(9, "smug")], clips=[("pointForward", AT(0))], talk=False), A("pirate3", -5.5, -1, 40, "laugh", talk=False)],
  close(-2, 2, side=3.0, dist=7.8, push=0.08), vfx=[RING(-0.4, 4.2, y=0.3, bob=False)], sfx=[E("crowd_laugh", 7, gain=-8), E("pop_c", 9)])

# ================================================================ 1. the kids' pool, the duck, the splash (10-30)
S("pool", at(10), "pool", [A("me", 2.4, 3.6, -20, "bigHappy", faces=[(17, "smug")], clips=[("raiseRight", 13)], **WHISTLE)],
  cam([2.0, 4.2, 2.8], [-0.6, 5.4, 12.5], push=0.22, fov=50, whip=-8),
  vfx=POOLW + [{"type": "rubberDuck", "pos": [-1, 0.1, -3], "yaw": 30, "scale": 1.2, "bob": True}, RING(2.5, -4.0, y=0.2), RING(-4, -1.6, y=0.2, color="#2a8ae0")],
  sound="whoosh", sfx=[E("transition"), E("pop_b", 17), E("whistle_blow", 14, gain=-6)])
S("slipped", at(19), "pool", [A("me", 1.6, 2.6, 160, "hollowShock", faces=[(21, "scream")], clips=[("slip", 21)], talk=False)],
  cam([1.4, 2.6, 2.4], [-2.8, 3.8, -5.8], push=0.12, fov=50, shake=IMPACT(L(22))),
  vfx=POOLW + [{"type": "rubberDuck", "pos": [1.2, 0.5, 3.4], "scale": 0.8, "fly": {"f0": L(21), "to": [-4, 0.2, -2], "spin": 0.5}}], sfx=[E("squeak", 21), E("slip_whoosh", 21), E("pop_c", 24)])
S("splash", at(26), "pool", [A("me", 0.0, -4.6, 30, "scream", clips=[("armsUp", AT(0))], rise=[{"f": 0, "v": 2.5}, {"f": 6, "v": -3.6}], contactShadow=0, talk=False)],
  cam([0, 1.4, -4.6], [4.0, 5.4, 6.0], push=0.2, fov=50, shake=IMPACT(5)),
  vfx=POOLW + [{"type": "bubbles", "mode": "burst", "from": [0, 0.4, -4.6], "speed": 0.5, "count": 90, "size": 0.35, "f0": 5},
               {"type": "foam", "pts": [[0, 0.2, -4.6, 1.6], [1.2, 0.2, -3.8, 0.9], [-1.1, 0.2, -5.2, 0.9]], "f0": 5}, {"type": "rubberDuck", "pos": [-2.8, 0.1, -5.6], "yaw": 60, "scale": 1.2, "bob": True}],
  sound="hit", sfx=[E("splash"), E("hit_low", gain=-6)])
S("300", at(28), "sea", [], move([0, 9, 0], [-40, 60, 70], [-46, 22, 62], fov=46, target2=[0, 10, 0], ease="easeOutCubic"),
  vfx=[PIRATE_SHIP(), {"type": "timeflash", "pos": [-30, 45, 40], "f0": -2, "size": 6, "dur": 7}], sound="whoosh",
  sfx=[E("transition"), E("whoosh_air"), E("waves", dur="shot", gain=-10), E("seagulls", 29, gain=-12)])

# ================================================================ 2. landing, pirates can't swim, the swim school (31-52)
LAND = (0.5, 4.0)
S("landed", at(31), "deck", [A("me", *LAND, -30, "hollowShock", faces=[(36, "blank")], clips=[("sitLanded", 32)], rise=[{"f": 0, "v": 9}, {"f": 6, "v": 0}], talk=False, **WHISTLE),
                             A("pirate1", -3.5, -2.5, 30, "hollowShock", talk=False), A("pirate4", 4.0, -1.0, -40, "hollowShock", talk=False)],
  med(0.5, 3.0, side=-3.0, dist=14, h=5.2, push=P, shake=IMPACT(L(32))), vfx=[steam(0.5, 0.3, 4, 16, "#ffffff", 3, 3, 0.4, 2)],
  sound="hit", sfx=[E("hit_low", 32), E("wood_creak", 33, gain=-6), E("splash", 32, gain=-10)])
S("funfact", at(41), "deck", [A(c, x, z, y, "worried", faces=[(45, "hollowShock")], clips=[("tremble", AT(k * 3))], talk=False) for k, (c, x, z, y) in enumerate([("pirate1", -4.6, 3.0, -90), ("pirate2", -4.4, 5.6, -100), ("pirate3", -4.8, 0.6, -80)])],
  cam([-6, 2.2, 3], [-12, 3.6, 12.0], push=0.15, fov=50), sfx=[E("pop_soft_in", 41), E("waves", dur="shot", gain=-10), E("click", 45)])
LINE = [("pirate1", -1.8, 6.0), ("pirate2", 0.6, 6.4), ("pirate3", 3.0, 6.0), ("pirate4", -4.0, 5.4)]
S("school", at(47), "deck", [A("me", 0.6, 1.4, 0, "bigHappy", faces=[(52, "smug")], clips=[("raiseRight", 49)], talk=False, **WHISTLE)] +
                            [A(c, x, z, 180, "worried", talk=False) for c, x, z in LINE],
  cam([0.4, 4.2, 4.0], [5.4, 6.2, -6.6], push=0.18, fov=50), vfx=[RING(x, z, y=2.7, color=["#ff5a1f", "#2a8ae0", "#f2c21a", "#ff5a1f"][k], scale=0.9, bob=False) for k, (c, x, z) in enumerate(LINE)],
  sfx=[E("whistle_blow", 50), E("pop_b", 52)])

# ================================================================ 3. lesson one and two (53-66)
CAPS = (SW[0], SW[1] + 2)
S("lesson1", at(53), "sea", [SWIM("captain", *CAPS, 32, "hollowShock", faces=[(57, "scream")], clips=[("armsUp", AT(4))], rise=[{"f": 0, "v": WATER}, {"f": L(57), "v": WATER}, {"f": L(57) + 30, "v": -10.5}]),
                             SWIM("me", SW[0] + 3.4, SW[1] + 4.6, 23, "smug", **WHISTLE)],
  cam([SW[0] + 1, -4.0, SW[1] + 2], [SW[0] + 7, 0.4, SW[1] + 13], push=0.15, fov=48), vfx=[PIRATE_SHIP(), AIR(*CAPS, f0=L(57) + 6, n=60)],
  sound="whoosh", sfx=[E("transition"), E("splash", 57), E("bubble_gurgle", 58, gain=-4)])
S("anchor", at(58), "sea", [SWIM("captain", *CAPS, 22, "scream", rise=[{"f": 0, "v": -7.0}, {"f": 34, "v": -9.6}])],
  cam([CAPS[0], -4.6, CAPS[1]], [CAPS[0] + 3.0, -2.8, CAPS[1] + 7.2], push=0.06, fov=44), vfx=[PIRATE_SHIP(), AIR(*CAPS, f0=0, n=80)], sfx=[E("bubble_gurgle", 58), E("pop", 60, gain=-6)])
SWIMMERS = lambda face="bigHappy", stack=1: [SWIM(c, x, z, y, face) for c, x, z, y in [("pirate1", 12.0, 9.0, 40), ("pirate2", 16.5, 10.5, 25), ("pirate3", 14.4, 6.8, 34)]]
SWIMRINGS = lambda: [RING(12.0, 9.0), RING(16.5, 10.5, color="#2a8ae0"), RING(14.4, 6.8, color="#f2c21a")]
S("floaties", at(61), "sea", SWIMMERS("nervous"), cam([14, -4.2, 9], [22, 0.5, 22], push=0.18, fov=48), vfx=[PIRATE_SHIP()] + SWIMRINGS(),
  sfx=[E("pop_b", 63), E("waves", dur="shot", gain=-10)])
S("lots", at(64), "sea", [SWIM("pirate4", 14.0, 10.0, 22, "bigHappy", faces=[(66, "laugh")], rise=[{"f": 0, "v": -4.4}])],
  cam([14.0, -2.2, 10.0], [17.0, -0.6, 17.5], push=0.07, fov=44), vfx=[PIRATE_SHIP()] + [RING(14.0, 10.0, y=-5.0 + k * 0.62, color=["#ff5a1f", "#2a8ae0", "#f2c21a", "#3ac070", "#ff5a1f"][k], bob=False) for k in range(5)],
  sfx=[E("pop", 64), E("pop_b", 65), E("pop_c", 66), E("pop", 66)])

# ================================================================ 4. the sharks (67-84)
S("showed", at(67), "sea", SWIMMERS("hollowShock"), cam([14, -4.5, 7], [24, 1.6, 26], push=0.12, fov=50, shake=RUMBLE(0, 40)),
  vfx=[PIRATE_SHIP(), FINS(c=(14, -2), r=10, n=4, speed=0.035)] + SWIMRINGS(), sound="whoosh", sfx=[E("riser_fear", 67, gain=-6), E("whoosh_short")])
S("hungry", at(72), "sea", [], cam([16, -4.6, 4], [19.5, -3.0, 11], push=0.06, fov=42), vfx=[PIRATE_SHIP(), FINS(c=(16, 3), r=2.2, n=1, speed=0.02, scale=2.4)], sound="hit", sfx=[E("growl", gain=-4)])
S("fast", at(73), "sea", [], move([15, -4.5, 8], [23, 3.0, 19], [22, 2.4, 17], fov=50, target2=[10, -4.5, 6]), vfx=[PIRATE_SHIP(), FINS(c=(15, 8), r=5, n=2, speed=0.09, scale=2.0)], sound="whoosh", sfx=[E("whoosh_quick"), E("splash", gain=-10)])
S("everywhere", at(74), "sea", SWIMMERS("scream"), cam([14, -5, 9], [30, 26, 34], push=0.12, fov=46), vfx=[PIRATE_SHIP(), FINS(c=(14, 9), r=9, n=9, speed=0.03)] + SWIMRINGS(),
  sound="hit", sfx=[E("riser", 74, lead=0.6, gain=-8)])
S("jumped", at(75), "deck", [A(c, x, 2.0 + k * 1.8, -90 + k * 10, "scream", faces=[(80, "hollowShock")], clips=[("sitLanded", AT(k * 4))], rise=[{"f": k * 4, "v": 7}, {"f": k * 4 + 7, "v": 0}], talk=False)
                             for k, (c, x) in enumerate([("pirate1", 3.6), ("pirate2", 1.0), ("pirate3", -1.6), ("captain", 2.2)])],
  med(0.8, 4.0, side=1.0, dist=15.0, h=6.2, ty=4.0, push=0.2, shake=IMPACT(4)), vfx=[steam(1.2, 0.3, 4.6, 18, "#ffffff", 3, 2.5, 0.3, 1.5)],
  sound="hit", sfx=[E("hit_low", 76), E("hit_low", 78, gain=-4), E("wood_creak", 80, gain=-6)])
S("except", at(83), "sea", [SWIM("me", 14, 10, 15, "blank", faces=[(84, "worried")], **WHISTLE)],
  cam([14, -4.0, 10], [16.0, -1.6, 17.5], push=0.08, fov=46), vfx=[PIRATE_SHIP(), FINS(c=(14, 10), r=6, n=5, speed=0.03)], sfx=[E("pop_soft_in", 84), E("waves", dur="shot", gain=-8)])

# ================================================================ 5. the teacher voice (85-100)
S("voice", at(85), "sea", [SWIM("me", 14, 10, 12, "grittedAngry", faces=[(90, "angryFrown")], clips=[("raiseRight", 87)], **WHISTLE)],
  cam([14, -2.4, 10], [15.4, -1.8, 16.6], push=0.06, fov=44), vfx=[PIRATE_SHIP(), FINS(c=(14, 10), r=6, n=5, speed=0.03)], sfx=[E("whistle_blow", 88, gain=-4), E("riser", 90, lead=0.7, gain=-8)])
S("norunning", at(92), "sea", [SWIM("me", 14, 10, -16, "angryTalk", clips=[("pointForward", 92)], talk=[92, 96])],
  cam([14, -2.0, 10], [12.2, -1.6, 16.2], push=0.05, fov=40, shake=IMPACT(L(96))), vfx=[PIRATE_SHIP(), FINS(c=(14, 10), r=5, n=4, speed=0.03)], sound="hit", sfx=[E("whistle_blow", 92), E("hit_low", 96)])
S("swamaway", at(97), "sea", [SWIM("me", 14, 10, 20, "smug", faces=[(100, "happyArcs")])],
  cam([14, -4, 6], [22, 12, 26], push=0.12, fov=48), vfx=[PIRATE_SHIP(), FINS(c=(14, 10), r=5, n=6, speed=0.03, flee=0, fleeSpeed=0.5)], sfx=[E("whoosh_air", 98), E("splash", 99, gain=-8)])

# ================================================================ 6. sunset: everyone swims; the loop (101-119)
S("caribbean", at(101), "endsea", SWIMMERS("laugh") + [SWIM("captain", 13.0, 12.6, 30, "bigHappy", clips=[("raiseRight", AT(6))])],
  cam([14, -4, 9], [24, 1.2, 25], push=0.18, fov=50), vfx=[PIRATE_SHIP(flag="skull")] + SWIMRINGS() + [RING(13.0, 12.6, color="#3ac070")], sound="whoosh",
  sfx=[E("transition"), E("crowd_cheer", 102, gain=-10), E("seagulls", 104, gain=-12)])
S("believe", at(109), "end", [A("me", 0.6, 3.0, 200, "nervous", faces=[(113, "laugh")], **WHISTLE)],
  close(0.6, 3.0, side=1.4, dist=-7.4, push=0.07), sfx=[E("pop_soft_in"), E("waves", dur="shot", gain=-12)])
S("loop", at(114), "end", [A("me", 0.6, 1.4, 0, "bigHappy", clips=[("raiseRight", AT(2))], talk=False, **WHISTLE)] + [A(c, x, z, 180, "bigHappy", talk=False) for c, x, z in LINE],
  move([0.4, 4.2, 4.0], [5.4, 6.2, -6.6], [9.0, 12.0, -14.0], fov=50, ease="easeInQuad", target2=[0.4, 4.0, 4.5]),
  vfx=[RING(x, z, y=2.7, color=["#ff5a1f", "#2a8ae0", "#f2c21a", "#ff5a1f"][k], scale=0.9, bob=False) for k, (c, x, z) in enumerate(LINE)],
  sfx=[E("whistle_blow", 115, gain=-6), E("riser", 118, lead=0.9, gain=-4)])

# two faces per actor in longer shots, so nobody holds one look
for i, s in enumerate(shots):
    nxt = shots[i + 1]["cue"] if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/pirate-swim.wav", "width": 1080, "height": 1920, "names": [], "sfx": [], "endHoldFrames": 2, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
