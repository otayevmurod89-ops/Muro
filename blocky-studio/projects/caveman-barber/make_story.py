"""Writes story.json for 'I OPENED A BARBERSHOP FOR CAVEMEN'. 9:16 (1080x1920). Shots in order, each with its cue word.
Hook: the bald chief trying to eat the hair dryer by the cave fire; the last words "...a barbershop for" loop back into
"Cavemen were about to eat my hair dryer". Day scenes in the jungle clearing, night scenes in the cave by firelight
(cameras look away from the bright mouth), a modern barbershop at the start and a museum near the end.
usage: python3 projects/caveman-barber/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

SHOP = {"width": 24, "depth": 16, "height": 10, "wall": "#e8e2d6", "wallDark": "#c8c0b0", "mortar": "#d0c8b8", "brickRows": 18, "tile": "#1e2a3a", "tileDark": "#141c28",
        "tileBand": [0, 3.2], "stoneBand": None, "floor": "#e8e4dc", "floorDark": "#2a2a2e", "ceiling": "#f2f0ea",
        "window": {"z": -1.5, "width": 5, "y0": 3, "y1": 8.6, "glow": 0.6, "sky": "#e8f0f8"}, "table": None, "chairs": []}
MUSEUM = {"wall": "#d8c8ae", "wallDark": "#b8a68a", "mortar": "#a89474", "tile": "#7a6a52", "tileDark": "#5a4c3a", "stoneBand": [0, 2.2], "stone": "#6a5a48", "stoneDark": "#4a3e30",
          "floor": "#8a6a4a", "floorDark": "#6a4e34", "ceiling": "#e8e0d0", "table": None, "chairs": [], "window": {"z": -5.5, "width": 0.1, "y0": 6.0, "y1": 6.1, "glow": 0.0, "sky": "#000000"}}
CAVE_DARK = {"fog": {"color": "#1a0c08", "density": 0.02}, "lights": {"hemi": {"sky": "#4a3030", "ground": "#1a0c08", "intensity": 1.0}, "key": {"color": "#ffb486", "intensity": 1.35, "from": [0.15, 0.6, -0.8], "shadow": False}}}
NIGHT = {"sky": {"top": "#0a1024", "horizon": "#3a2a3a", "gradientHeight": 0.4, "haze": "#2a2030", "hazeHeight": 0.05, "cloudLight": "#4a4050", "cloudDark": "#1a1420", "cloudCover": 0.3, "cloudScale": 1, "cloudSeed": 3},
         "fog": {"color": "#0e1018", "density": 0.018}, "lights": {"hemi": {"sky": "#4a5a8a", "ground": "#100c0a", "intensity": 1.05}, "key": {"color": "#9ab0e0", "intensity": 1.3, "from": [0.4, 0.7, 0.6], "shadow": True, "softness": 3}}}
SCENES = {
    "shop":   dict(set="kitchen", setParams=SHOP, look="INTERIOR_NEUTRAL", shadow={"focus": [0, 0, -4], "extent": 14}),
    "museum": dict(set="kitchen", setParams=MUSEUM, look="INTERIOR_NEUTRAL", lookOverrides={"lights": {"hemi": {"sky": "#f0e4d0", "ground": "#6a5440", "intensity": 1.5}, "key": {"color": "#ffe8c8", "intensity": 2.1, "from": [0.3, 0.9, 0.5], "shadow": True}}}, shadow={"focus": [0, 0, -2], "extent": 16}),
    "cave":   dict(set="cave", setParams={"view": "inside", "fire": None, "paintings": True}, look="NIGHT_EMBER", lookOverrides=CAVE_DARK, shadow={"focus": [0, 0, 3], "extent": 16}),
    "jungle": dict(set="jungle", setParams={"keepOut": [[-6, -10, 9]]}, look="JUNGLE_DAY", shadow={"focus": [0, 0, -2], "extent": 24}),
    "dusk":   dict(set="jungle", setParams={"evening": True}, look="JUNGLE_DUSK", shadow={"focus": [0, 0, -2], "extent": 24}),
    "night":  dict(set="jungle", setParams={"evening": True, "keepOut": [[-2, -14, 10]]}, look="JUNGLE_DUSK", lookOverrides=NIGHT, shadow={"focus": [0, 0, -5], "extent": 26}),
    "wide":   dict(set="jungle", setParams={"keepOut": [[-6, -10, 9]]}, look="JUNGLE_DAY", shadow={"focus": [0, 0, -2], "extent": 46}),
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

def S(id, cue, scene, actors, camera, vfx=(), sound=None, sfx=(), **over):
    for i, a in enumerate(actors):
        if a.get("talk") is False: del a["talk"]
        elif "talk" not in a and i == 0 and a["character"] == "me" and a["faces"][0]["v"] in TALKERS: a["talk"] = True
    base = json.loads(json.dumps(SCENES[scene]))
    s = {"id": f"{len(shots) + 1:02d}_{id}", "cue": cue, **base, "actors": actors, "camera": camera}
    if vfx: s["vfx"] = [dict(x) for x in vfx]
    if sound: s["sound"] = sound
    for k, v in over.items():
        if isinstance(v, dict) and isinstance(s.get(k), dict): s[k] = {**s[k], **v}
        else: s[k] = v
    sfx = list(sfx)
    bed = {"cave": [E("fire", dur="shot", gain=-12), E("cave_amb", dur="shot", gain=-18)], "night": [E("fire", dur="shot", gain=-14), E("wind", dur="shot", gain=-16)],
           "jungle": [E("jungle_amb", dur="shot", gain=-16)], "wide": [E("jungle_amb", dur="shot", gain=-14)], "dusk": [E("jungle_birds", dur="shot", gain=-18)]}.get(scene, [])
    sfx += [b for b in bed if not any(x["type"] == b["type"] for x in sfx)]
    out = [x for x in sfx if os.path.exists(os.path.join(HERE, "..", "..", "sfx", x["type"] + ".wav"))]
    if out: s["sfx"] = out
    shots.append(s)

# ---------------------------------------------------------------- the barber's things
HAIR = "#3a2414"
FIRE = (0, 2.0)
CAMPFIRE = lambda x=FIRE[0], z=FIRE[1], power=55, **k: {"type": "campfire", "pos": [x, 0, z], "power": power, "shadow": True, **k}
CHAIR = lambda x=0, z=-2, yaw=20: {"type": "barberChair", "pos": [x, 0, z], "yaw": yaw}
SEAT = lambda **k: dict(rise=[{"f": 0, "v": 2.9}], contactShadow=0, **k)
def SEATED(ch, x=0, z=-2, yaw=20, face="blank", faces=(), clips=(), **k): return A(ch, x, z, yaw, face, faces, [("sitLanded", AT(0))] + list(clips), talk=False, **SEAT(**k))
BURST = lambda frm, f0=0, n=40, color=HAIR, **k: {"type": "hairBurst", "from": list(frm), "dir": k.pop("dir", [1, 0.5, -0.7]), "f0": f0, "over": k.pop("over", 24), "count": n, "color": color, "speed": k.pop("speed", 0.26), **k}
PILE = lambda x, z, r=2.6, n=70, color=HAIR: {"type": "hairPile", "pos": [x, 0, z], "radius": r, "count": n, "color": color}
FLASH = lambda pos, f0=-3, size=2.5, dur=5: {"type": "timeflash", "pos": list(pos), "f0": f0, "size": size, "dur": dur}
STATION = lambda buzz=10 ** 6: {"type": "barberStation", "pos": [0, 0, -6.6], "buzz": buzz}
MIRROR = (1.3, 2.8)
WALLP = {"type": "wallPainting", "pos": [1.5, 6.5, 13], "yaw": 180, "size": 6}
def MAMMOTH(x, z, yaw=0, **k): return {"type": "dino", "kind": "mammoth", "pos": [x, 0, z], "yaw": yaw, "scale": k.pop("scale", 0.75), **k}
TRUNK = props(dict(shape="cyl", pos=[-9.5, 12, -15], size=[1.7, 24], color="#5a4632"), dict(shape="cyl", pos=[-9.5, 0.6, -15], size=[2.6, 1.2], color="#4a3a28"))
LEAVES = lambda f0=0: {"type": "beans", "mode": "rain", "count": 120, "area": [-14, -20, -4, -10], "top": 16, "ground": 0, "f0": f0, "over": 40, "size": 0.2, "gravity": 0.01, "color": "#5a8a2a"}
CAVE_CHAIR = (3.4, 5.0, 200)

# ================================================================ HOOK (0-12): the dryer, the bald tribe, the haircut
S("eat", at(0), "cave", [A("chief_bald", -0.6, 4.2, 175, "angryTalk", faces=[(4, "scream")], prop="hairDryer", clips=[("drink", AT(3))], talk=False)],
  cam([-0.6, 5.6, 4.2], [0.8, 5.8, -5.6], push=0.06, fov=46, shake=TREMBLE(0, 30)), vfx=[CAMPFIRE(2.8, 1.4)], sfx=[E("hair_dryer", dur="shot", gain=-6), E("chew", 4, gain=-6)])
S("closein", at(5), "cave", [A("me", 0.8, 0.6, 170, "scream", talk=False), A("cave1_bald", -1.8, 4.0, 190, "angryTalk", clips=[("reachForward", AT(0))], talk=False),
                            A("cave2_bald", 3.4, 4.4, 200, "grittedAngry", clips=[("reachForward", AT(3))], talk=False), A("chief_bald", 0.9, 6.4, 180, "scream", prop="hairDryer", clips=[("raiseRight", AT(2))], talk=False)],
  cam([0.9, 4.4, 3.0], [1.2, 5.4, -7.5], push=0.3, fov=50), vfx=[CAMPFIRE(-2.6, -1.6)], sfx=[E("whoosh_short"), E("growl", 6, gain=-6)])
S("haircut", at(8), "jungle", [SEATED("chief", face="hollowShock", faces=[(11, "scream")]), A("me", 2.6, -0.6, -110, "smug", prop="clippers", clips=[("reachForward", AT(0))])],
  cam([0.5, 4.6, -1.5], [6.2, 6.4, 9.0], push=0.25, fov=44), vfx=[CHAIR(), BURST([1.4, 6.2, -2.2], f0=2, n=22), PILE(0.5, -0.8, n=40)],
  sound="whoosh", sfx=[E("transition"), E("clippers", dur="shot", gain=-4)])

# ================================================================ 1. the barbershop, the sink, the zap (13-32)
S("barber", at(13), "shop", [A("me", 0.6, -2.6, 0, "bigHappy", faces=[(19, "smug")], prop="clippers", clips=[("holdOut", 17)])],
  med(0.6, -2.6, side=2.0, dist=11.5, push=P, whip=-8), vfx=[STATION(), CHAIR(4.0, -3.0, -30)], sound="whoosh", sfx=[E("whoosh_short"), E("pop_b", 19), E("clippers", 17, gain=-12)])
S("sink", at(20), "shop", [A("me", 2.8, -3.8, 210, "neutralTalk", faces=[(22, "hollowShock")], clips=[("reachForward", 22)])],
  cam([-1.5, 3.2, -6.4], [1.8, 6.6, -2.6], push=0.12, fov=44), vfx=[STATION()], sfx=[E("splash", 23, gain=-4), E("click", 22)])
S("bzzzt", at(26), "shop", [A("me", -4.4, -4.6, 75, "scream", clips=[("tremble", 26)], talk=False)],
  cam([-2.4, 3.6, -6.0], [3.8, 5.8, -2.0], push=0.08, fov=46, shake=TREMBLE(0, 24)), vfx=[STATION(buzz=0)], sfx=[E("zap", 26), E("clippers", 26, gain=-4)])
S("zapped", at(27), "shop", [A("me", 0.4, -3.2, 20, "scream", clips=[("armsUp", 28)], rise=[{"f": 0, "v": 0}, {"f": L(29), "v": 1.6}], talk=False)],
  med(0.4, -3.2, side=3.0, dist=12.5, h=5.6, ty=5.0, push=0.3, shake=IMPACT(L(28))), vfx=[STATION(buzz=-20), FLASH([0.4, 4.5, -2.6], f0=L(30) - 4, size=3, dur=4)],
  sound="hit", sfx=[E("zap", 28), E("riser_burst", 30, lead=0.4)])
S("years", at(30), "wide", [], move([0, 6, -2], [-34, 52, 46], [-22, 26, 34], fov=46, target2=[0, 4, -2], ease="easeOutCubic"),
  vfx=[FLASH([-14, 30, 20], f0=-2, size=6, dur=7)], sound="whoosh", sfx=[E("transition"), E("whoosh_air"), E("jungle_birds", 31, gain=-12)])

# ================================================================ 2. landing in the cave with the kit (33-48)
S("landed", at(33), "cave", [A("me", 0.6, 0.0, 170, "hollowShock", faces=[(37, "blank")], clips=[("sitLanded", 34)], rise=[{"f": 0, "v": 9}, {"f": L(34) + 5, "v": 0}], talk=False)],
  med(0.6, 0.6, side=-2.6, dist=-12.5, h=5.2, push=P, shake=IMPACT(L(34) + 5)), vfx=[CAMPFIRE(-2.6, 3.0), FLASH([2.6, 5, 2.0], f0=L(34) - 2, size=1.6, dur=4)],
  sound="hit", sfx=[E("hit_low", 34), E("rocks_drop", 35, gain=-10)])
S("chair", at(38), "cave", [A("me", 1.2, 2.6, 160, "smug", faces=[(41, "happyArcs")], clips=[("pointForward", 40)])],
  cam([2.4, 4.4, 4.0], [-2.4, 5.8, -6.6], push=0.18, fov=46), vfx=[CAMPFIRE(-1.6, 3.2), {"type": "barberChair", "pos": [3.4, 0, 5.0], "yaw": 200}, FLASH([3.4, 3, 5], f0=L(40) - 3, size=2, dur=5)],
  sfx=[E("pop_c", 40), E("metal_creak", 41, gain=-8)])
MIRV = {"type": "standMirror", "pos": [MIRROR[0], 0, MIRROR[1]], "yaw": -55}
S("mirror", at(42), "cave", [], cam([MIRROR[0], 4.6, MIRROR[1]], [-5.6, 5.6, 8.6], push=0.18, fov=46),
  vfx=[CAMPFIRE(-4.4, 2.0), MIRV, FLASH([MIRROR[0], 4, MIRROR[1]], f0=L(43) - 3, size=2, dur=5)], sfx=[E("pop_b", 43)])
S("combs", at(44), "cave", [A("me", 0.6, 3.0, 175, "bigHappy", faces=[(47, "smug")], prop="comb", clips=[("holdOut", 46)])],
  close(0.6, 3.0, side=-1.5, dist=-7.6, push=0.07), vfx=[CAMPFIRE(2.6, 4.6)], sfx=[E("pop_c", 46), E("click", 48)])

# ================================================================ 3. the chief and the mirror (49-62)
CHIEF_M = (-1.0, 4.4, 165)
MIRV2 = {"type": "standMirror", "pos": [0.4, 0, 1.6], "yaw": -15}
S("never", at(49), "cave", [A("chief", *CHIEF_M, "hollowShock", faces=[(53, "blank")], talk=False, look=[0.3, 0.0])],
  cam([-1.0, 5.0, 4.0], [-5.6, 5.6, -5.4], push=0.12, fov=46), vfx=[CAMPFIRE(3.0, 6.6), MIRV2], sfx=[E("pop_soft_in", 52)])
S("punched", at(56), "cave", [A("chief", *CHIEF_M, "grittedAngry", faces=[(58, "angryTalk")], clips=[("castForward", 57)], talk=False)],
  cam([-0.6, 4.8, 3.2], [-5.0, 5.0, -3.4], push=0.08, fov=48, shake=IMPACT(L(57) + 3)), vfx=[CAMPFIRE(3.0, 6.6), MIRV2], sfx=[E("punch", 57), E("glass_crack", 58, gain=-4)])
S("lost", at(61), "cave", [A("chief", *CHIEF_M, "scream", clips=[("slip", 61)], talk=False)],
  med(-1.0, 4.4, side=-4.4, dist=-12, h=5.4, push=P, shake=IMPACT(L(62))), vfx=[CAMPFIRE(3.0, 6.6), MIRV2],
  sfx=[E("slip_whoosh", 61), E("hit_low", 62), E("crowd_laugh", 62, gain=-14)])

# ================================================================ 4. the shave (63-87)
S("naturally", at(63), "cave", [A("me", 0.4, 2.6, 170, "smug", faces=[(64, "happyArcs")], prop="clippers", clips=[("raiseRight", 64)])],
  close(0.4, 2.6, side=1.6, dist=-7.6, push=0.07), vfx=[CAMPFIRE(-2.4, 4.2)], sfx=[E("pop_soft_in"), E("clippers", 64, gain=-10)])
S("shaved", at(65), "jungle", [A("me", 2.6, -0.6, -110, "smug", faces=[(72, "bigHappy")], prop="clippers", clips=[("reachForward", 71)]), SEATED("chief", face="worried", faces=[(72, "hollowShock")])],
  cam([0.5, 4.6, -1.6], [-4.8, 6.0, 9.4], push=0.25, fov=44), vfx=[CHAIR(), BURST([-0.2, 6.2, -2.4], f0=L(72), n=26, dir=[-1, 0.5, -0.7]), PILE(0.5, -0.6, n=30)],
  sound="whoosh", sfx=[E("transition"), E("clippers", 71, dur="shot", gain=-4)])
S("mistake", at(75), "jungle", [A("me", 2.6, -0.6, -60, "nervous", faces=[(76, "worried")], prop="clippers", talk=False)],
  close(2.6, -0.6, side=-1.8, dist=7.6, push=0.07), vfx=[CHAIR(), PILE(0.5, -0.8, n=80)], sfx=[E("pop_c", 76)])
S("without", at(77), "jungle", [SEATED("chief_bald", face="blank", faces=[(82, "worried")])],
  cam([0.0, 5.7, -2.0], [2.4, 6.4, 6.6], push=0.12, fov=42), vfx=[CHAIR(), PILE(0.5, -0.8, n=90)], sfx=[E("pop_soft_in", 79), E("riser", 85, lead=0.6, gain=-10)])
S("egg", at(85), "jungle", [SEATED("chief_bald", face="blank", faces=[(87, "hollowShock")], look=[0, 0.1])],
  cam([0.0, 6.0, -2.0], [0.6, 6.2, 2.8], push=0.05, fov=34), vfx=[CHAIR()], sfx=[E("bell_pop", 87, gain=-4)])

# ================================================================ 5. the laugh, the mammoth, the craze (88-108)
TRIBE = lambda suf="", face="laugh", clip="cheerLoop": [A(f"cave{k + 1}{suf}", x, z, y, face, clips=[(clip, AT(k * 3))] if clip else [], talk=False)
                                                       for k, (x, z, y) in enumerate([(-3.2, 2.4, 25), (-0.8, 3.8, 5), (1.8, 3.2, -15), (4.2, 2.0, -35)])]
S("laughed", at(88), "jungle", TRIBE(), med(0.4, 2.8, side=1.4, dist=16.5, h=6.0, ty=4.4, push=0.15), sfx=[E("crowd_laugh", 89, dur="shot", gain=-4)])
S("mammoth", at(93), "wide", [], cam([-5, 5, -9], [16, 8, 20], push=0.12, fov=48),
  vfx=[MAMMOTH(0, 0, 0, path=[{"f": 0, "pos": [7, -3]}, {"f": L(99) - fr(93) + 2, "pos": [-7.6, -12.6]}], states=[{"f": 0, "v": "charge"}]), TRUNK],
  sfx=[E("stomp_heavy", 94), E("elephant_trumpet", 95, gain=-6), E("stomp_heavy", 97)])
S("tree", at(99), "wide", [], cam([-7.0, 6, -12.0], [6.0, 7.4, 6.0], push=0.08, fov=44, shake=IMPACT(0)),
  vfx=[MAMMOTH(-6.4, -11.4, 40, states=[{"f": 0, "v": "dizzy"}]), TRUNK, LEAVES(-6)], sound="hit", sfx=[E("hit_low"), E("wood_snap", gain=-4)])
S("suddenly", at(100), "jungle", [A("chief_bald", 2.4, 2.8, 210, "smug", talk=False)] + [A(f"cave{k + 1}", x, z, y, "bigHappy", faces=[(105, "laugh")], clips=[("pointForward", AT(k * 4))], talk=False)
                                                                                   for k, (x, z, y) in enumerate([(-3.6, 4.6, 160), (-1.4, 6.0, 170), (1.4, 6.2, 190), (3.6, 4.8, 205)])],
  cam([0, 4.4, 2.6], [-2.4, 6.4, -8.4], push=0.2, fov=50, whip=6), sound="whoosh", sfx=[E("whoosh_air", 100), E("crowd_cheer", 102, dur="shot", gain=-10)])

# ================================================================ 6. sunset: forty heads, twelve beards, one goat (109-122)
S("sunset", at(109), "dusk", [A("me", 2.6, -0.6, -110, "bigHappy", prop="clippers", clips=[("reachForward", AT(0))]), SEATED("cave1", face="happyArcs"),
                              A("cave2_bald", -4.4, 3.0, 40, "smug", talk=False), A("cave3_bald", -6.2, 1.2, 50, "bigHappy", talk=False)],
  cam([0, 4.4, -1.4], [5.8, 6.6, 10.4], push=0.22, fov=48), vfx=[CHAIR(), BURST([1.4, 6.0, -2.2], f0=0, n=22), PILE(0.5, -0.8, 3.6, 160)],
  sound="whoosh", sfx=[E("transition"), E("clippers", dur="shot", gain=-6)])
S("forty", at(113), "dusk", [A(f"{c}_bald", x, z, y, f, clips=[("cheerLoop", AT(k * 3))], talk=False) for k, (c, x, z, y, f) in
                             enumerate([("chief", -0.4, 1.0, 0, "bigHappy"), ("cave1", -3.0, 2.6, 20, "laugh"), ("cave2", 2.4, 2.4, -20, "happyArcs"), ("cave3", -1.6, 4.8, 10, "bigHappy"), ("cave4", 1.4, 5.0, -10, "laugh")])],
  med(0, 2.6, side=-1.6, dist=17, h=6.2, ty=4.4, push=0.15), vfx=[PILE(0, 3, 5, 200)], sfx=[E("crowd_cheer", 114, gain=-8), E("pop_b", 115)])
S("beards", at(116), "dusk", [A("cave3_bald", 0.2, 1.0, -10, "smug", faces=[(117, "bigHappy")], prop="handMirror", clips=[("holdOut", 116)], talk=False)],
  close(0.2, 1.0, side=1.6, dist=7.6, push=0.07), vfx=[PILE(0.6, 2, 3, 120)], sfx=[E("scissors", 116), E("scissors", 117), E("pop_c", 117)])
S("goat", at(119), "dusk", [A("me", 2.8, 1.6, -100, "smug", faces=[(121, "laugh")], prop="clippers", clips=[("reachForward", 119)], talk=False)],
  cam([0.4, 2.6, 1.0], [2.8, 4.4, 8.4], push=0.12, fov=44, shake=TREMBLE(L(121), 20)), vfx=[{"type": "goat", "pos": [0, 0, 1.0], "yaw": 70, "scale": 1.0, "color": "#e8c8bc"}, PILE(0.4, 1.2, 1.8, 60, "#ece6da")],
  sfx=[E("clippers", 119, gain=-8), E("goat", 121)])

# ================================================================ 7. cold night: chattering, the dryer, "bald man fix" (123-157)
BALDS = lambda face="worried", clip="tremble": [A(f"{c}_bald", x, z, y, face, clips=[(clip, AT(k * 2))] if clip else [], talk=False)
                                                for k, (c, x, z, y) in enumerate([("cave1", -3.0, 4.0, 165), ("cave2", 3.0, 4.4, 195), ("cave3", -1.4, 6.6, 175), ("cave4", 1.6, 6.8, 185)])]
S("night", at(123), "night", [A("chief_bald", -1.6, -0.6, 30, "worried", clips=[("tremble", AT(0))], talk=False), A("cave2_bald", 2.2, -1.0, -30, "hollowShock", clips=[("tremble", AT(3))], talk=False)],
  cam([0, 3.8, 0.4], [3.0, 5.6, 11.0], push=0.2, fov=48), vfx=[CAMPFIRE(0, 1.8, power=70, embers=14)], sound="whoosh", sfx=[E("transition"), E("wind", dur="shot", gain=-8)])
S("really", at(128), "night", [A("chief_bald", -1.6, -0.6, 30, "hollowShock", faces=[(129, "worried")], clips=[("tremble", AT(0))], talk=False)],
  close(-1.6, -0.6, side=1.6, dist=7.4, push=0.06, shake=TREMBLE(0, 40)), vfx=[CAMPFIRE(0, 1.8, power=70)], sfx=[E("wind", dur="shot", gain=-6)])
S("bald", at(130), "cave", [A("chief_bald", 0.4, 4.6, 180, "worried", clips=[("tremble", AT(1))], talk=False)] + BALDS(),
  cam([0, 4.2, 4.0], [0.8, 6.2, -8.6], push=0.22, fov=50), vfx=[CAMPFIRE(0, 1.4)], sfx=[E("wind", dur="shot", gain=-12)])
S("teeth", at(135), "cave", [A("cave1_bald", 0.0, 3.0, 175, "grittedAngry", faces=[(AT(k * 4), v) for k, v in enumerate(["hollowShock", "grittedAngry"] * 6)], clips=[("tremble", AT(0))], talk=False)],
  close(0.0, 3.0, side=-1.2, dist=-7.2, push=0.05, shake=TREMBLE(0, 40)), vfx=[CAMPFIRE(2.2, 0.6)], sfx=[E("teeth_chatter", 136), E("hit_low", 138, gain=-14), E("hit_low", 139, gain=-14)])
S("grabbed", at(140), "cave", [A("chief_bald", -1.2, 4.0, 160, "angryFrown", faces=[(143, "smug")], prop="hairDryer", clips=[("reachForward", 142)], talk=False),
                               A("me", 2.0, 2.4, 230, "hollowShock", faces=[(147, "scream")], talk=False)],
  cam([0.2, 4.4, 3.4], [-2.6, 5.6, -7.6], push=0.22, fov=48), vfx=[CAMPFIRE(3.4, 6.4)], sfx=[E("whoosh_quick", 142), E("hair_dryer", 144, dur="shot", gain=-10)])
S("eatit", at(147), "cave", [A("chief_bald", -0.6, 4.2, 175, "smug", faces=[(149, "scream")], prop="hairDryer", clips=[("drink", 147)], talk=False)],
  cam([-0.6, 5.6, 4.2], [-2.2, 6.0, -5.4], push=0.06, fov=46), vfx=[CAMPFIRE(2.8, 1.4)], sfx=[E("chew", 149), E("crunch", 150, gain=-6), E("hair_dryer", dur="shot", gain=-10)])
S("fix", at(153), "cave", [A("chief_bald", -0.6, 4.2, 180, "angryTalk", faces=[(157, "grittedAngry")], prop="hairDryer", clips=[("pointForward", 155)], talk=[153, 156])],
  close(-0.6, 4.2, side=0.8, dist=-6.8, push=0.06, shake=IMPACT(L(157))), vfx=[CAMPFIRE(1.6, 1.0)], sfx=[E("growl", 157), E("pop_c", 155)])

# ================================================================ 8. sweep, sap, hedgehogs (158-183)
S("swept", at(158), "cave", [A("me", 0.8, 3.4, 200, "nervous", faces=[(162, "worried")], prop="mop", clips=[("scrub", 160)])],
  cam([0.8, 3.4, 3.4], [2.0, 4.4, -6.0], push=0.18, fov=48), vfx=[CAMPFIRE(-2.6, 1.6), PILE(0.0, 5.0, 3.0, 160)], sfx=[E("scrub_brush", 160, dur="shot", gain=-6)])
S("glued", at(167), "cave", [A("me", 1.4, 4.0, 230, "smug", faces=[(171, "bigHappy")], prop="sapBowl", clips=[("reachForward", 168)]), SEATED("chief_bald", *CAVE_CHAIR, face="worried")],
  cam([2.6, 4.6, 4.6], [-2.6, 6.2, -4.4], push=0.2, fov=46), vfx=[CAMPFIRE(-1.6, 2.0), {"type": "barberChair", "pos": [CAVE_CHAIR[0], 0, CAVE_CHAIR[1]], "yaw": CAVE_CHAIR[2]}],
  sfx=[E("mud_squelch", 168, gain=-4), E("splat", 172, gain=-6)])
S("stuck", at(176), "cave", [SEATED("chief_hog", *CAVE_CHAIR, face="blank", faces=[(178, "worried")])],
  cam([CAVE_CHAIR[0], 5.8, CAVE_CHAIR[1]], [CAVE_CHAIR[0] - 1.8, 6.4, CAVE_CHAIR[1] - 6.6], push=0.06, fov=40),
  vfx=[CAMPFIRE(-1.6, 2.0), {"type": "barberChair", "pos": [CAVE_CHAIR[0], 0, CAVE_CHAIR[1]], "yaw": CAVE_CHAIR[2]}], sfx=[E("splat", 177, gain=-6)])
S("hedgehog", at(179), "cave", [A("chief_hog", 0.4, 4.6, 180, "hollowShock", talk=False)] + [A(a["character"].replace("_bald", "_hog"), *a["pos"], a["yaw"], "blank", talk=False) for a in BALDS()],
  med(0.2, 5.0, side=1.2, dist=-13.5, h=5.8, ty=4.4, push=P), vfx=[CAMPFIRE(0, 1.4)], sfx=[E("pop_b", 182), E("crowd_murmur", dur="shot", gain=-14)])

# ================================================================ 9. the mammoth comes back, the big haircut, the hats (184-215)
HOGS = lambda: [A(f"cave{k + 1}_hog", x, z, y, "hollowShock", clips=[("tremble", AT(k * 2))], talk=False) for k, (x, z, y) in enumerate([(-5.4, 3.0, 150), (5.0, 3.4, 210)])]
S("cameback", at(184), "night", [] + HOGS(), cam([-2, 6, -8], [3.4, 5.2, 12.0], push=0.12, fov=48),
  vfx=[CAMPFIRE(0, 2.0, power=120, embers=14), MAMMOTH(0, 0, 0, hairy=1.5, path=[{"f": 0, "pos": [-6, -20]}, {"f": 50, "pos": [-2, -14]}], states=[{"f": 0, "v": "walk"}, {"f": 50, "v": "idle"}])],
  sound="whoosh", sfx=[E("transition"), E("stomp_heavy", 185), E("stomp_heavy", 187), E("riser_fear", 186, gain=-8)])
S("angry", at(189), "night", [], cam([-1.6, 7.0, -8.0], [1.0, 6.4, 16.0], push=0.08, fov=32, shake=IMPACT(0)),
  vfx=[CAMPFIRE(1.6, 2.0, power=120), MAMMOTH(-2, -14, 10, hairy=1.5, states=[{"f": 0, "v": "charge"}])], sound="hit", sfx=[E("growl"), E("stomp_heavy", gain=-4)])
S("hairy", at(190), "night", [], cam([-2, 7.0, -14.0], [6.0, 1.4, 2.0], push=0.08, fov=50),
  vfx=[CAMPFIRE(2.4, 0.0, power=120), MAMMOTH(-2, -14, 20, hairy=1.6, states=[{"f": 0, "v": "idle"}])], sound="hit", sfx=[E("hit_low", gain=-8), E("wind", gain=-10)])
S("huge", at(191), "night", [A("chief_hog", 8.0, 9.0, 200, "scream", clips=[("armsUp", AT(4))], talk=False)],
  cam([-1, 7, -9], [3.0, 2.2, 17.0], push=0.12, fov=50, shake=RUMBLE(4, 30)),
  vfx=[CAMPFIRE(0, 2.4, power=120), MAMMOTH(-2, -14, 10, hairy=1.6, states=[{"f": 0, "v": "trumpet"}])], sound="hit", sfx=[E("elephant_trumpet"), E("stomp_heavy", 191)])
S("naturally2", at(192), "night", [A("me", 1.6, 2.4, -20, "smug", faces=[(193, "happyArcs")], prop="clippers", clips=[("raiseRight", 193)])],
  close(1.6, 2.4, side=1.6, dist=7.6, push=0.07), vfx=[CAMPFIRE(-1.0, 1.0, power=80)], sfx=[E("pop_soft_in"), E("clippers", 193, gain=-8)])
S("bighaircut", at(194), "night", [A("me", 4.6, -10.4, -100, "bigHappy", faces=[(199, "laugh")], prop="clippers", clips=[("reachForward", 195)])],
  cam([0.6, 5.0, -12.0], [12.0, 7.4, 4.0], push=0.15, fov=50),
  vfx=[CAMPFIRE(5.0, -2.0, power=120), MAMMOTH(-2, -14, 70, hairy=1.5, states=[{"f": 0, "v": "idle"}, {"f": L(199), "v": "happy"}]),
       BURST([3.0, 6.0, -11.4], f0=L(195), n=90, color="#5a3e26", dir=[0.6, 0.7, 0.3], spread=1.2, speed=0.3, over=50), PILE(2.0, -10.4, 4.0, 200, "#5a3e26")],
  sfx=[E("clippers", 195, dur="shot", gain=-2), E("elephant_trumpet", 199, gain=-10)])
S("hats", at(201), "cave", [A("me", 1.0, 3.2, 175, "bigHappy", faces=[(207, "laugh")], prop="woolHat", clips=[("holdOut", 203)])],
  med(1.0, 3.6, side=-2.0, dist=-12.5, push=P), vfx=[CAMPFIRE(-4.4, -0.6), {"type": "hatPile", "pos": [3.4, 0, 4.6], "count": 16}], sfx=[E("pop_b", 206), E("pop_c", 207), E("pop", 208)])
S("warm", at(209), "cave", [A(f"{c}_hat", x, z, y, f, clips=[("dance", AT(k * 4))], talk=False) for k, (c, x, z, y, f) in
                            enumerate([("chief", 0.2, 5.0, 180, "bigHappy"), ("cave1", -3.0, 3.6, 150, "laugh"), ("cave2", 3.0, 3.8, 210, "happyArcs"), ("cave3", -1.6, 7.0, 170, "laugh"), ("cave4", 1.8, 7.2, 190, "bigHappy")])],
  med(0, 4.4, side=-1.8, dist=-17, h=6.2, ty=4.4, push=0.15), vfx=[CAMPFIRE(0, 1.4)], sound="whoosh", sfx=[E("transition"), E("crowd_cheer", 210, dur="shot", gain=-8), E("drum", 211, gain=-8)])

# ================================================================ 10. the painting, the scientists, the loop (216-249)
S("painted", at(216), "cave", [A("chief_hat", -4.4, 9.6, 60, "bigHappy", faces=[(221, "smug")], clips=[("pointForward", 219)], talk=False)],
  cam([1.2, 6.4, 13.0], [-1.5, 6.6, 3.0], push=0.14, fov=46), vfx=[CAMPFIRE(-0.6, 6.0, power=60), WALLP], sfx=[E("stone_scrape", 219, gain=-8), E("pop_b", 221)])
MUSE = [{"type": "wallPainting", "pos": [0, 6.4, -7.7], "yaw": 0, "size": 6.4}, props(dict(shape="box", pos=[0, 6.4, -7.85], size=[7.6, 5.8, 0.1], color="#5a4c3a"), dict(shape="box", pos=[0, 2.6, -7.5], size=[2.4, 0.7, 0.2], color="#e8e2d0"))]
S("scientists", at(226), "museum", [], cam([0, 6.4, -7.7], [2.6, 6.0, 6.0], push=0.45, fov=44), vfx=MUSE, sound="whoosh", sfx=[E("transition"), E("camera_shutter", 231, gain=-4), E("riser", 232, lead=0.6, gain=-10)])
S("pair", at(234), "museum", [A("me", 2.4, -3.0, -20, "deadpan", faces=[(238, "smug")], prop="scissors", clips=[("holdOut", 235)])],
  close(2.4, -3.0, side=-1.8, dist=7.8, push=0.07), vfx=MUSE, sfx=[E("scissors", 236), E("scissors", 237), E("pop_c", 238)])
S("canttell", at(239), "museum", [A("me", 2.4, -3.0, 10, "nervous", faces=[(242, "worried")], prop="scissors")],
  close(2.4, -3.0, side=1.6, dist=7.4, push=0.06), vfx=MUSE, sfx=[E("pop_soft", 241)])
S("loop", at(244), "cave", [A("me", 1.0, 3.0, 200, "bigHappy", prop="clippers", clips=[("reachForward", AT(2))]), SEATED("chief_hat", *CAVE_CHAIR, face="happyArcs")] +
  [A(f"cave{k + 1}_hat", x, z, 190, "bigHappy", talk=False) for k, (x, z) in enumerate([(-1.4, 6.6), (-3.4, 7.6), (0.6, 8.4)])],
  move([1.8, 4.6, 4.6], [-2.6, 6.0, -5.0], [-4.0, 8.6, -12.0], fov=50, ease="easeInQuad"),
  vfx=[CAMPFIRE(-3.0, 7.0), {"type": "barberChair", "pos": [CAVE_CHAIR[0], 0, CAVE_CHAIR[1]], "yaw": CAVE_CHAIR[2]}, PILE(2.6, 4.2, 2.0, 50)],
  sfx=[E("riser", 248, lead=0.9, gain=-4), E("clippers", 245, dur="shot", gain=-10)])

# two faces per actor in longer shots, so nobody holds one look
for i, s in enumerate(shots):
    nxt = shots[i + 1]["cue"] if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/caveman-barber.wav", "width": 1080, "height": 1920, "names": [], "sfx": [], "endHoldFrames": 2, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
