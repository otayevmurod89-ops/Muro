"""Writes story.json for 'I ACCIDENTALLY MADE THE DINOSAURS EXTINCT'. 9:16 (1080x1920), ~44.3 s.
Hook: the burning asteroid over the volcano, the T-rex roaring up at it, the narrator's guilty face, in 3.2 s.
"...waiting for that asteroid" loops into "That asteroid that wiped out the dinosaurs?".
Every narrator yaw is computed to face the shot's camera (lessons: no backs to camera).
usage: python3 projects/dino-extinct/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

SPACE = {"width": 24, "depth": 16, "height": 10, "wall": "#c8d0da", "wallDark": "#9aa6b4", "mortar": "#aab4c0", "brickRows": 10, "tile": "#2a3440", "tileDark": "#1e2630",
         "tileBand": [0, 2.6], "stoneBand": None, "floor": "#5a6470", "floorDark": "#3a424c", "ceiling": "#dde2e8", "window": {"z": -1.5, "width": 8, "y0": 3.5, "y1": 8.8, "glow": 0.4, "sky": "#0a1430"}, "table": None, "chairs": []}
HOME = {"width": 24, "depth": 16, "height": 10, "wall": "#e8dcc8", "wallDark": "#c8b8a0", "mortar": "#d8ccb8", "brickRows": 14, "tile": "#9a6a4a", "tileDark": "#7a5038", "tileBand": [0, 2.4],
        "stoneBand": None, "floor": "#8a6a4a", "floorDark": "#6a4e34", "ceiling": "#f2ece2", "window": {"z": -1.5, "width": 6, "y0": 3.2, "y1": 8.4, "glow": 0.8, "sky": "#f6c890"}, "table": None, "chairs": []}
HOMEN = dict(HOME, window={"z": -1.5, "width": 6, "y0": 3.2, "y1": 8.4, "glow": 0.25, "sky": "#101a3a"})
POST = lambda exp, sat=1.1, gain=(1.02, 1.01, 0.96): {"post": {"toneMapping": "none", "exposure": exp, "bloom": {"strength": 0.32, "radius": 0.7, "threshold": 0.9}, "ao": {"radius": 1.6, "intensity": 1.0},
                                                     "grade": {"saturation": sat, "contrast": 1.04, "lift": [0.02, 0.03, 0.02], "gain": list(gain), "gamma": 1, "vignette": 0.1}}}
KEEP = {"keepOut": [[2, -38, 16]], "real": True}
SCENES = {
    "space":  dict(set="kitchen", setParams=SPACE, look="INTERIOR_NEUTRAL", lookOverrides={"lights": {"hemi": {"sky": "#cfe0ff", "ground": "#5a6470", "intensity": 1.6}, "key": {"color": "#e8f0ff", "intensity": 1.9, "from": [0.4, 0.8, 0.6], "shadow": True}}}, shadow={"focus": [0, 0, -3], "extent": 14}),
    "jungle": dict(set="jungle", setParams=KEEP, look="JUNGLE_DAY", lookOverrides=POST(1.32), shadow={"focus": [0, 0, -12], "extent": 36}),
    "impact": dict(set="jungle", setParams=KEEP, look="JUNGLE_DUSK", lookOverrides=dict(POST(1.0, 1.02, (1.0, 0.97, 0.96)), fog={"color": "#7a6c66", "density": 0.0026}, lights={"hemi": {"sky": "#9aa4cc", "ground": "#4a4430", "intensity": 1.7}, "key": {"color": "#ffd2a8", "intensity": 3.2, "from": [-0.45, 0.55, 0.7], "shadow": True, "softness": 3}}), shadow={"focus": [0, 0, -12], "extent": 36}),
    "home":   dict(set="kitchen", setParams=HOME, look="CAFE_WARM", shadow={"focus": [0, 0, -2], "extent": 12}),
    "night":  dict(set="kitchen", setParams=HOMEN, look="CAFE_WARM", lookOverrides=dict(POST(0.95, 0.95, (0.88, 0.95, 1.1)), lights={"hemi": {"sky": "#6a78c0", "ground": "#3a3028", "intensity": 0.85}, "key": {"color": "#b4c4ff", "intensity": 1.8, "from": [-0.3, 0.8, -0.6], "shadow": True}}), shadow={"focus": [0, 0, -2], "extent": 12}),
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
    bed = {"jungle": [E("jungle_amb", dur="shot", gain=-15)], "dusk": [E("jungle_birds", dur="shot", gain=-16)]}.get(scene, [])
    sfx += [b for b in bed if not any(x["type"] == b["type"] for x in sfx)]
    out = [x for x in sfx if os.path.exists(os.path.join(HERE, "..", "..", "sfx", x["type"] + ".wav"))]
    if out: s["sfx"] = out
    shots.append(s)

BEDS = {"jungle": [E("jungle_amb", dur="shot", gain=-15)], "impact": [E("rumble", dur="shot", gain=-14)], "space": [E("engine_idle", dur="shot", gain=-20)], "home": [], "night": []}
_S = S
def S(id, cue, scene, actors, camera, vfx=(), sound=None, sfx=(), **over):
    sfx = list(sfx) + [b for b in BEDS.get(scene, []) if not any(x["type"] == b["type"] for x in sfx)]
    _S(id, cue, scene if scene in SCENES else "jungle", actors, camera, vfx, sound, sfx, **over)

def cpos(c):                       # the camera's first position
    return c["keys"][0]["pos"]
def YAW(x, z, camera, turn=0):
    cx, _, cz = cpos(camera); return round(math.degrees(math.atan2(cx - x, cz - z)) + turn, 1)
def F(ch, x, z, camera, face, faces=(), clips=(), turn=0, **k):
    """an actor whose yaw faces the shot's camera (plus turn degrees)"""
    cx, _, cz = cpos(camera); yaw = math.degrees(math.atan2(cx - x, cz - z)) + turn
    return A(ch, x, z, round(yaw, 1), face, faces, clips, **k)

# ---------------------------------------------------------------- the things
TX, TZ = 2, -40
def REX(states=(("idle", 0),), pos=None, yaw=0, **k):
    return {"type": "realRex", "pos": list(pos or [TX, 0, TZ]), "yaw": yaw, "scale": 0.95, "states": [{"f": f, "v": v} for v, f in states], **k}
ROCK = lambda path=None, pos=None, scale=9, **k: dict({"type": "asteroid", "scale": scale, "burn": 1, "light": k.pop("light", 60)}, **({"path": path} if path else {"pos": pos}), **k)
GLOW = lambda f0=-30, pos=(-40, 90, -220), strength=0.12: {"type": "skyGlow", "f0": f0, "pos": list(pos), "strength": strength}
FLASH = lambda pos, f0=-3, size=2, dur=4: {"type": "timeflash", "pos": list(pos), "f0": f0, "size": size, "dur": dur}
DESK = lambda alarm=10 ** 6: {"type": "controlDesk", "pos": [0, 0, -5.4], "alarm": alarm}
NEST = lambda x, z: [{"type": "hairPile", "pos": [x, 0, z], "radius": 1.6, "count": 70, "color": "#b89058"}] + [{"type": "egg", "pos": [x + dx, 0.1, z + dz], "scale": 0.5} for dx, dz in [(-0.5, 0.2), (0.5, -0.1), (0.0, -0.5)]]
SKULL = {"type": "dino", "kind": "trex", "skull": True, "pos": [-3.6, 3.2, -6.6], "yaw": 30, "scale": 0.16}
SHELF = props(dict(shape="box", pos=[-3.6, 3.0, -6.9], size=[3.4, 0.2, 1.2], color="#6a4a30"))
TABLE = props(dict(shape="box", pos=[0, 1.6, -1.6], size=[4.4, 0.2, 2.6], color="#7a5236"), dict(shape="cyl", pos=[-1.8, 0.8, -2.6], size=[0.15, 1.6], color="#5a3a24"),
              dict(shape="cyl", pos=[1.8, 0.8, -2.6], size=[0.15, 1.6], color="#5a3a24"), dict(shape="cyl", pos=[-1.8, 0.8, -0.6], size=[0.15, 1.6], color="#5a3a24"), dict(shape="cyl", pos=[1.8, 0.8, -0.6], size=[0.15, 1.6], color="#5a3a24"))
HEN = lambda x, z, yaw=0, st="idle", **k: {"type": "realHen", "pos": [x, k.pop("y", 0), z], "yaw": yaw, "scale": k.pop("scale", 1.0), "states": [{"f": 0, "v": st}] if isinstance(st, str) else st, **k}
FLAREGUN = dict(prop="flareGun")

# ================================================================ HOOK (0-9): the asteroid, the T-rex, the guilty face
C = move([-30, 95, -190], [10, 80, 40], [4, 84, 26], fov=50, target2=[-20, 85, -180])
S("asteroid", at(0), "impact", [], C, vfx=[ROCK(path=[{"f": 0, "pos": [-60, 125, -210]}, {"f": 60, "pos": [-8, 80, -185]}], scale=11, light=40)],
  sound="hit", sfx=[E("meteor"), E("rumble", gain=-6)])
S("roar", at(3), "impact", [], cam([TX, 15, TZ + 21], [TX + 6, 5, TZ + 41], push=0.06, fov=46, shake=RUMBLE(0, 30)), vfx=[REX((("roar", 0),))], sound="hit", sfx=[E("rex_roar"), E("hit_low")])
C = close(0.6, -2, side=1.4, dist=7.6, push=0.07)
S("me", at(7), "impact", [F("me", 0.6, -2, C, "nervous", faces=[(9, "deadpan")], **FLAREGUN)], C, vfx=[GLOW(-40)], sfx=[E("pop_soft_in", 7), E("pop_c", 9)])

# ================================================================ 1. the space centre (10-25)
C = cam([0.4, 3.2, -3.0], [-2.4, 5.2, 8.0], push=0.22, fov=50, whip=-8)
S("janitor", at(10), "space", [F("me", 1.8, -1.6, C, "bigHappy", faces=[(16, "smug")], prop="mop", clips=[("scrub", AT(2))])], C, vfx=[DESK()],
  sound="whoosh", sfx=[E("transition"), E("scrub_brush", 11, dur="shot", gain=-10), E("pop_b", 16)])
C = cam([0.9, 3.6, -3.0], [-2.2, 5.4, 8.0], push=0.12, fov=52)
S("mopped", at(18), "space", [F("me", 2.6, -2.0, C, "smug", faces=[(23, "hollowShock")], prop="mop", clips=[("reachForward", 21)], turn=-45)], C, vfx=[DESK()],
  sfx=[E("scrub_brush", 18, dur="shot", gain=-8), E("click", 24), E("pop", 24, gain=-6)])
C = med(0.8, -1.4, side=2.4, dist=11.5, h=5.0, ty=4.4, push=0.25, shake=TREMBLE(0, 24))
S("alarm", at(24), "space", [F("me", 0.8, -1.4, C, "scream", clips=[("armsUp", AT(2))])], C, vfx=[DESK(alarm=0)], sound="hit", sfx=[E("alarm", dur="shot", gain=-4)])
C = med(0.6, -1.0, side=1.8, dist=11.5, h=5.4, ty=5.0, push=0.3, shake=IMPACT(0))
S("whoosh", at(25), "space", [F("me", 0.6, -1.0, C, "scream", clips=[("armsUp", AT(0))], rise=[{"f": 0, "v": 0}, {"f": 14, "v": 3.0}], talk=False)], C,
  vfx=[DESK(alarm=-20)], sound="hit", sfx=[E("whoosh_air"), E("riser_burst", 26, lead=0.4)])
S("years", at(26), "jungle", [], move([0, 10, -40], [0, 95, 12], [0, 62, 8], fov=50, target2=[0, 20, -50], ease="easeOutCubic"),
  vfx=[REX((("walk", 0),), pos=[TX, 0, TZ - 6])], sound="whoosh", sfx=[E("transition"), E("whoosh_air"), E("jungle_birds", 28, gain=-12)])

# ================================================================ 2. the T-rex, the chase (30-46)
C = cam([1.0, 8.0, -10.0], [-0.6, 3.6, 5.5], push=0.1, fov=60, shake=IMPACT(L(31) + 4))
S("landed", at(30), "jungle", [F("me", 0.6, -1.6, C, "hollowShock", faces=[(37, "scream")], clips=[("sitLanded", 31)], rise=[{"f": 0, "v": 8}, {"f": L(31) + 4, "v": 0}], talk=False)], C,
  vfx=[REX((("idle", 0), ("open", L(37))), pos=[TX, 0, TZ + 8]), FLASH([-2, 5, -5], f0=L(31) - 3, size=1.5, dur=4)], sound="hit", sfx=[E("hit_low", 31), E("growl", 37)])
S("nothappy", at(38), "jungle", [], cam([TX, 13, TZ + 19], [TX - 10, 13, TZ + 37], push=0.06, fov=44, shake=IMPACT(L(41))), vfx=[REX((("snap", 0), ("roar", L(41))))], sfx=[E("growl"), E("rex_roar", 41, gain=-6)])
RUN = [{"f": 0, "pos": [0.4, -8.0]}, {"f": 30, "pos": [0.4, 2.0]}]
C = move([0.4, 4.0, -4.0], [0.4, 4.8, 9.0], [0.4, 4.8, 15.0], fov=50, ease="linear")
S("ran", at(42), "jungle", [A("me", 0.4, -8.0, 0, "scream", clips=[("runLeaning", AT(0))], path=RUN, talk=False)], C,
  vfx=[REX((("walk", 0),), pos=[TX, 0, TZ], path=[{"f": 0, "pos": [TX, TZ]}, {"f": 30, "pos": [TX, TZ + 8]}], yaw=None)], sound="whoosh", sfx=[E("whoosh_quick"), E("stomp_heavy", 43)])
C = cam([1.0, 6.0, -10.0], [4.0, 4.0, 12.0], push=0.12, fov=56, shake=RUMBLE(0, 40))
S("faster", at(44), "jungle", [A("me", 0.4, -2.0, 15, "scream", clips=[("runLeaning", AT(0))], path=[{"f": 0, "pos": [0.4, -6.0]}, {"f": 30, "pos": [1.2, -0.5]}], talk=False)], C,
  vfx=[REX((("walk", 0),), path=[{"f": 0, "pos": [TX, TZ + 4]}, {"f": 30, "pos": [TX, TZ + 14]}], yaw=None)], sound="hit", sfx=[E("stomp_heavy", 44), E("stomp_heavy", 45), E("rex_roar", 46, gain=-8)])

# ================================================================ 3. the flare, the asteroid (47-75)
C = cam([0.8, 5.0, -1.0], [-1.4, 2.6, 7.4], push=0.08, fov=52)
S("flare", at(47), "jungle", [F("me", 0.8, -1.0, C, "grittedAngry", faces=[(52, "smug")], clips=[("raiseRight", 48)], **FLAREGUN)], C,
  vfx=[{"type": "flare", "from": [0.4, 7.4, -0.6], "to": [-30, 95, -150], "f0": L(49), "dur": 40}, REX((("walk", 0),), pos=[TX, 0, TZ - 4])], sfx=[E("flare_shot", 49), E("whoosh_air", 50, gain=-6)])
S("sky", at(52), "jungle", [], move([-25, 80, -140], [12, 62, 30], [8, 70, 24], fov=52, target2=[-30, 92, -150]),
  vfx=[{"type": "flare", "from": [0.4, 7.4, -0.6], "to": [-30, 95, -150], "f0": -12, "dur": 40, "size": 3}], sfx=[E("whoosh_air", gain=-6)])
C = close(0.8, -1.0, side=-1.6, dist=7.4, push=0.07)
S("mistake", at(56), "jungle", [F("me", 0.8, -1.0, C, "smug", faces=[(57, "hollowShock")], look=[0, 0.5], **FLAREGUN)], C, sfx=[E("pop_soft_in"), E("riser_fear", 57, gain=-10)])
S("hit", at(58), "impact", [], move([-35, 100, -170], [10, 85, 30], [6, 86, 20], fov=48, target2=[-30, 95, -170]),
  vfx=[{"type": "flare", "from": [0.4, 7.4, -0.6], "to": [-30, 95, -150], "f0": -30, "dur": 30 + L(60), "size": 3}, ROCK(path=[{"f": 0, "pos": [-110, 120, -200]}, {"f": L(60) + 2, "pos": [-32, 97, -152]}, {"f": L(60) + 60, "pos": [-10, 70, -120]}], scale=9, light=30),
       FLASH([-32, 97, -152], f0=L(60) + 2, size=10, dur=6)], sound="hit", sfx=[E("hit_low", 60), E("explosion", 60, gain=-6)])
S("earth", at(64), "impact", [], move([-10, 75, -160], [6, 66, 40], [4, 64, 30], fov=52, shake=RUMBLE(0, 40)),
  vfx=[ROCK(path=[{"f": 0, "pos": [-30, 140, -260]}, {"f": 60, "pos": [-10, 60, -110]}], scale=14, light=40), GLOW(0, (-15, 90, -200), 0.18)], sfx=[E("meteor"), E("rumble", gain=-4), E("riser", 66, lead=0.8, gain=-8)])
S("rexup", at(69), "impact", [], cam([TX, 15, TZ + 20], [TX - 5, 5, TZ + 41], push=0.05, fov=44), vfx=[REX((("spit", 0),))], sfx=[E("growl", 70, gain=-10)])
C = close(0.8, -1.0, side=1.2, dist=7.0, push=0.05, y=-0.4)
S("meup", at(73), "impact", [F("me", 0.8, -1.0, C, "hollowShock", look=[0, 0.8], **FLAREGUN)], C, vfx=[GLOW(-40)], sfx=[E("pop_soft", 74)])
S("tenkm", at(76), "impact", [], cam([-8, 78, -170], [18, 64, 40], push=0.14, fov=56, shake=RUMBLE(0, 60)),
  vfx=[ROCK(pos=[-10, 85, -190], scale=34, light=10, burn=0.5), GLOW(-40, (-10, 85, -220), 0.15)], sound="hit", sfx=[E("meteor", gain=-2), E("rumble"), E("rex_roar", 79, gain=-10)])

# ================================================================ 4. the egg (84-94)
C = cam([-3.8, 1.6, -4.6], [1.0, 4.2, 4.2], push=0.15, fov=54)
S("grabbed", at(84), "impact", [F("me", -2.6, -2.6, C, "scream", faces=[(88, "grittedAngry")], clips=[("reachForward", 85)], talk=False)], C,
  vfx=NEST(-4.4, -5.0) + [GLOW(-40)], sfx=[E("whoosh_quick", 85), E("pop_c", 90)])
C = close(0.6, -2.0, side=1.4, dist=7.6, push=0.07)
S("egg", at(92), "impact", [F("me", 0.6, -2.0, C, "worried", faces=[(94, "dotSmile")], prop="egg", clips=[("hug", AT(0))])], C, vfx=[GLOW(-40)], sfx=[E("pop_soft_in"), E("bell_pop", 94, gain=-8)])

# ================================================================ 5. home: the chicken (95-115)
C = cam([0, 2.2, -1.4], [1.6, 4.4, 6.0], push=0.12, fov=46)
S("hatched", at(95), "home", [F("me", 1.9, -3.4, C, "worried", faces=[(98, "hollowShock")], talk=False)], C,
  vfx=[{"type": "egg", "pos": [0, 1.7, -1.4], "scale": 0.6, "crack": L(97), "hatch": L(98)}, TABLE, SHELF, SKULL], sound="whoosh", sfx=[E("transition"), E("egg_crack", 97)])
C = cam([0, 3.0, -1.4], [0.6, 3.6, 3.6], push=0.05, fov=42)
S("chicken", at(99), "home", [], C, vfx=[HEN(0, -1.4, 10, y=1.7, scale=0.8), {"type": "egg", "pos": [0.9, 1.7, -1.8], "scale": 0.6, "hatch": -20}, TABLE, SHELF, SKULL],
  sfx=[E("chicken_cluck", 100), E("pop_b", 101)])
C = cam([-1.0, 2.7, 0.8], [1.6, 2.3, 7.4], push=0.1, fov=48)
S("cousins", at(102), "home", [], C, vfx=[HEN(-1.0, 0.8, YAW(-1.0, 0.8, C), st="up", y=0, scale=1.2), TABLE, SHELF, SKULL], sfx=[E("chicken_cluck", 104, gain=-6), E("rex_roar", 108, gain=-18)])
CH = [{"f": 0, "pos": [-6, -2.5]}, {"f": 30, "pos": [0, -0.5]}, {"f": 60, "pos": [2.5, 2.5]}]
C = cam([0, 3.0, -1.0], [0, 6.0, 14.0], push=0.12, fov=60)
S("chases", at(110), "home", [A("me", 0, 0, 90, "scream", faces=[(112, "hollowShock")], clips=[("runLeaning", AT(0))], path=[{"f": 0, "pos": [-3, -1]}, {"f": 30, "pos": [3, 1]}, {"f": 60, "pos": [3.5, 4]}], talk=False)], C,
  vfx=[HEN(-5, -4, 90, st="run", path=CH, scale=1.3), TABLE, SHELF, SKULL], sfx=[E("chicken_cluck", 112), E("whoosh_quick", 113), E("scream", 114, gain=-10)])

# ================================================================ 6. night: the stare, the loop (116-127)
C = cam([0, 2.6, -5.0], [1.6, 3.6, 2.6], push=0.12, fov=46)
S("stares", at(116), "night", [], C, vfx=[HEN(0, -5.0, YAW(0, -5.0, C), st="up", scale=1.35), SHELF, SKULL], sound="whoosh", sfx=[E("transition"), E("clock_tick", dur="shot", gain=-12)])
C = cam([0, 3.1, -4.8], [0.6, 3.6, -0.8], push=0.1, fov=42)
S("waiting", at(124), "night", [], C, vfx=[HEN(0, -5.0, YAW(0, -5.0, C), st="up", scale=1.35), SHELF], sfx=[E("riser", 126, lead=0.9, gain=-4)])

# two faces per actor in longer shots, so nobody holds one look
for i, s in enumerate(shots):
    nxt = shots[i + 1]["cue"] if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/dino-extinct.wav", "width": 1080, "height": 1920, "names": [], "sfx": [], "endHoldFrames": 2, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
