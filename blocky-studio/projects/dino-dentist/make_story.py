"""Writes story.json for 'I OPENED A DENTIST OFFICE FOR DINOSAURS...'. Shots in order, each with the word index it starts on.
usage: python3 projects/dino-dentist/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

# ---------------------------------------------------------------- scenes
INSIDE = {"lights": {"hemi": {"sky": "#eef2f6", "ground": "#9aa4ae", "intensity": 1.9}, "key": {"color": "#fff6ec", "intensity": 1.9, "from": [0.5, 0.8, 0.7], "shadow": True}}}
CLINIC = {"wall": "#eef2f4", "wallDark": "#d6dde2", "mortar": "#cbd3d8", "brickRows": 14, "tile": "#7fc6d2", "tileDark": "#5aa8b6", "stoneBand": None,
          "floor": "#e4eaee", "floorDark": "#c8d0d6", "ceiling": "#f2f4f6", "table": None, "chairs": []}
MUSEUM = {"wall": "#d8c8ae", "wallDark": "#b8a68a", "mortar": "#a89474", "tile": "#7a6a52", "tileDark": "#5a4c3a", "stoneBand": [0, 2.2], "stone": "#6a5a48", "stoneDark": "#4a3e30",
          "floor": "#8a6a4a", "floorDark": "#6a4e34", "ceiling": "#e8e0d0", "table": None, "chairs": [], "window": {"z": -5.5, "width": 0.1, "y0": 6.0, "y1": 6.1, "glow": 0.0, "sky": "#000000"}}
JUNGLE = dict(set="jungle", look="JUNGLE_DAY", shadow={"focus": [0, 0, -6], "extent": 46})
DARK = {"fog": {"color": "#120406", "density": 0.06}, "lights": {"hemi": {"sky": "#7a3a3e", "ground": "#3a1410", "intensity": 1.1}, "key": {"color": "#ffd0b0", "intensity": 0.5, "from": [0.2, 0.9, 0.3], "shadow": False}}}
SCENES = {
    "clinic": dict(set="kitchen", setParams=CLINIC, look="INTERIOR_NEUTRAL", lookOverrides=INSIDE, shadow={"focus": [0, 0, -2], "extent": 16}),
    "jungle": dict(JUNGLE),
    "dusk":   dict(JUNGLE, look="JUNGLE_DUSK", setParams={"evening": True}),
    "mouth":  dict(set="jungle", setParams={"trees": 0, "ferns": 0, "volcano": False}, look="JUNGLE_DAY", lookOverrides=DARK, shadow={"focus": [0, 0, -2], "extent": 16}),
    "museum": dict(set="kitchen", setParams=MUSEUM, look="INTERIOR_NEUTRAL", lookOverrides={"lights": {"hemi": {"sky": "#f0e4d0", "ground": "#6a5440", "intensity": 1.5}, "key": {"color": "#ffe8c8", "intensity": 2.1, "from": [0.3, 0.9, 0.5], "shadow": True}}}, shadow={"focus": [0, 0, -2], "extent": 16}),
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
def props(*items): return {"type": "props", "items": [dict(i) for i in items]}
def steam(x, y, z, n=18, color="#b8d890", spread=4, size=3, op=0.5): return {"type": "steam", "pos": [x, y, z], "count": n, "spread": spread, "rise": 2, "size": size, "period": 40, "color": color, "opacity": op}

# ---------------------------------------------------------------- the clearing: where everything stands
CH = (-4, -2)          # the dental chair
BAG = (-1.2, 0.8)      # the bag of lollipops
XR = (-10, -5)         # the X-ray machine (it came too)
ME = (0, 2.5)
BABY = (4.2, 3.0)      # the baby Triceratops
TX, TZ, TS = 2, -40, 0.95   # the T-rex
def CHAIR(**k): return {"type": "dentalChair", "pos": [CH[0], 0, CH[1]], "yaw": 25, **k}
def BAGV(): return {"type": "lollibag", "pos": [BAG[0], 0, BAG[1]], "yaw": -20, "open": True}
def XRAY(**k): return {"type": "xray", "pos": [XR[0], 0, XR[1]], "yaw": 40, **k}
def REX(states=("idle",), pos=None, yaw=0, **k):
    st = [{"f": 0, "v": states[0]}] + [{"f": f, "v": v} for f, v in states[1:]] if isinstance(states, (list, tuple)) and states and isinstance(states[0], str) and len(states) == 1 else states
    return {"type": "dino", "kind": "trex", "pos": list(pos or [TX, 0, TZ]), "yaw": yaw, "scale": TS, "states": st if isinstance(st, list) else [{"f": 0, "v": "idle"}], **k}
def ST(*pairs): return [{"f": f, "v": v} for f, v in pairs]
def TRIKE(x, z, yaw, state="idle", scale=0.75, **k): return {"type": "dino", "kind": "trike", "pos": [x, 0, z], "yaw": yaw, "scale": scale, "states": ST((0, state)), **k}
def BABYV(state="idle", pos=BABY, yaw=-100, **k): return {"type": "dino", "kind": "trike", "baby": True, "scale": 0.3, "pos": [pos[0], 0, pos[1]], "yaw": yaw, "states": ST((0, state)) if isinstance(state, str) else state, **k}
def SAURO(x, z, yaw, scale=0.7, state="idle", **k): return {"type": "dino", "kind": "sauro", "pos": [x, 0, z], "yaw": yaw, "scale": scale, "states": ST((0, state)), **k}
def ROCK(x, y, z, s=0.22): return props(dict(shape="cyl", pos=[x, y, z], size=[s, s * 1.2], color="#7a7268"))
# the queue: dinosaurs in a line from the chair out into the jungle, every mouth open
FACE = lambda x, z: round(math.degrees(math.atan2(CH[0] - x, CH[1] - z)))
def QUEUE(state="open", f0=0):
    return [TRIKE(9, -6, FACE(9, -6), state), TRIKE(15, -13, FACE(15, -13), state, 0.85), BABYV(ST((0, state)), (6.5, -1.5), FACE(6.5, -1.5)),
            TRIKE(22, -22, FACE(22, -22), state, 0.9), SAURO(38, -40, -130, 0.6, "idle" if state == "open" else state), SAURO(-30, -50, 140, 0.55, "idle" if state == "open" else state)]

def S(id, cue, scene, actors, camera, vfx=(), crowds=(), sound=None, sfx=(), **over):
    for i, a in enumerate(actors):
        if a.get('talk') is False: del a['talk']
        elif 'talk' not in a and i == 0 and a['character'] == 'me' and a['faces'][0]['v'] in TALKERS: a['talk'] = True
    s = {"id": f"{len(shots) + 1:02d}_{id}", "cue": cue, **json.loads(json.dumps(SCENES[scene])), "actors": actors, "camera": camera}
    vfx = [{k: v for k, v in x.items() if not (k == "yaw" and v is None)} for x in vfx]
    if SCENES[scene]["set"] == "jungle":
        ko = []
        for d in vfx:
            if d.get("type") != "dino" or d.get("skull"): continue
            sc = d.get("scale", 1); y = math.radians(d.get("yaw", 0)); fx, fz = math.sin(y), math.cos(y)
            spots = [(d["pos"][0], d["pos"][2])] + [tuple(k["pos"]) for k in d.get("path", [])]
            if d["kind"] == "trex": rings = [(22, 5), (11, 7), (0, 8), (-13, 6), (-26, 5)]; k = sc / 0.95
            elif d["kind"] == "trike": rings = [(7, 5), (0, 6), (-7, 4)]; k = sc / 0.75 * (0.6 if d.get("baby") else 1)
            else: rings = [(22, 6), (8, 7), (-8, 7), (-24, 5)]; k = sc / 0.6
            for (x0, z0) in spots:
                for off, rad in rings: ko.append([round(x0 + fx * off * k, 1), round(z0 + fz * off * k, 1), round(rad * k, 1)])
        if ko: over = {**over, "setParams": {**SCENES[scene].get("setParams", {}), **over.get("setParams", {}), "keepOut": ko}}
    if vfx: s["vfx"] = list(vfx)
    if crowds: s["crowds"] = list(crowds)
    if sound: s["sound"] = sound
    for k, v in over.items():
        if isinstance(v, dict) and isinstance(s.get(k), dict): s[k] = {**s[k], **v}
        else: s[k] = v
    out = [x for x in sfx if os.path.exists(os.path.join(HERE, "..", "..", "sfx", x["type"] + ".wav"))]
    if out: s["sfx"] = out
    shots.append(s)

# ================================================================ 1. the sneeze (0-18)
CL_ME = (1.5, 0.5); CL_X = (-3, -3)
CLX = lambda **k: {"type": "xray", "pos": [CL_X[0], 0, CL_X[1]], "yaw": 30, **k}
CLC = lambda: {"type": "dentalChair", "pos": [4.5, 0, -3.5], "yaw": -30}
S("sneeze", at(0), "clinic", [A("me", *CL_ME, -60, "nervous", faces=[(1, "eyesClosedTalk"), (3, "hollowShock")], clips=[("handUpQuick", 1)], prop="drill")],
  med(CL_ME[0], CL_ME[1], side=-3, dist=11, push=P), vfx=[CLX(), CLC()], sfx=[E("pop_soft_in"), E("whoosh_quick", 1)])
S("xray", at(4), "clinic", [A("me", *CL_ME, -60, "hollowShock", talk=False)], cam([CL_X[0] + 0.6, 6.4, CL_X[1] + 3.2], [CL_X[0] + 5.5, 5.5, CL_X[1] + 9.5], push=0.25, fov=40),
  vfx=[CLX(), CLC()], sfx=[E("click", 5, gain=-6), E("click", 4)])
S("firstday", at(8), "clinic", [A("me", *CL_ME, 10, "smug", faces=[(12, "bigHappy")], prop="drill", clips=[("presentPlate", 10)])], close(CL_ME[0], CL_ME[1], side=-1.4, push=0.06),
  vfx=[CLX(), CLC()], sfx=[E("pop_b", 12)])
S("flashed", at(13), "clinic", [A("me", *CL_ME, -60, "scream", clips=[("armsUp", 14)])], med(CL_ME[0], CL_ME[1], side=3, dist=10, push=0.3, shake=IMPACT(L(14))),
  vfx=[CLX(flash=L(14)), CLC(), {"type": "timeflash", "pos": [CL_ME[0], 4, CL_ME[1]], "f0": L(14) + 2, "size": 14}], sound="whoosh", sfx=[E("riser", 13, gain=-4), E("riser_burst", 14)])
S("millions", at(16), "jungle", [], move([0, 12, -30], [6, 5, 20], [3, 6, 12], fov=52, target2=[0, 10, -36]),
  vfx=[SAURO(-30, -50, 140, 0.7, "walk"), SAURO(36, -70, -150, 0.6), TRIKE(14, -12, -60, "walk", 0.8)], sound="whoosh", sfx=[E("transition"), E("jungle_birds", dur="shot", gain=-12)])

# ================================================================ 2. landed among dinosaurs (19-33)
S("landed", at(19), "jungle", [A("me", *ME, 20, "hollowShock", faces=[(21, "blank")], clips=[("sitLanded", 19)])], med(ME[0], ME[1], side=3, dist=13, h=4, push=P, shake=IMPACT(3)),
  vfx=[CHAIR(), BAGV(), XRAY(), {"type": "timeflash", "pos": [ME[0], 4, ME[1]], "f0": -6, "size": 12, "dur": 10}, TRIKE(12, -10, -100, "idle", 0.8)], sound="hit", sfx=[E("hit_low"), E("jungle_birds", dur="shot", gain=-12)])
S("chair", at(23), "jungle", [A("me", *ME, 30, "worried", faces=[(26, "nervous")], prop="drill", clips=[("presentPlate", 26)])], cam([CH[0] + 1, 3.2, CH[1]], [CH[0] + 9, 4.5, CH[1] + 11], push=0.22),
  vfx=[CHAIR(), BAGV(), XRAY()], sfx=[E("pop_c", 25), E("pop_c", 27)])
S("coin", at(28), "jungle", [A("me", *ME, 20, "smug", faces=[(32, "dotSmile")], prop="coin", clips=[("presentPlate", 28)])], close(ME[0], ME[1], side=1.8, push=0.06),
  vfx=[CHAIR(), BAGV()], sfx=[E("money", 29), E("pop_b", 33)])
S("lollipops", at(32), "jungle", [], cam([BAG[0], 1.2, BAG[1]], [BAG[0] + 3.5, 3.0, BAG[1] + 5], push=0.2, fov=40), vfx=[CHAIR(), BAGV()], sfx=[E("pop_soft", 33)])

# ================================================================ 3. the baby Triceratops (34-65)
HIDE = (CH[0] + 0.6, CH[1] - 3.2)
S("hid", at(34), "jungle", [A("me", HIDE[0], HIDE[1], 20, "nervous", faces=[(37, "worried")], look=[0.2, 0])], cam([HIDE[0], 4.2, HIDE[1]], [HIDE[0] + 4, 3.4, HIDE[1] + 13], push=0.15),
  vfx=[CHAIR(), BAGV(), TRIKE(14, -8, -110, "walk", 0.8)], sfx=[E("whoosh_short", 35), E("pop_soft", 37)])
S("found", at(41), "jungle", [A("me", HIDE[0], HIDE[1], 60, "hollowShock", talk=False)],
  cam([HIDE[0] + 1.8, 3.0, HIDE[1]], [HIDE[0] + 8, 3.8, HIDE[1] + 11], push=0.18, fov=50),
  vfx=[CHAIR(), BABYV(ST((0, "walk"), (L(45), "happy")), path=[{"f": 0, "pos": [HIDE[0] + 9, HIDE[1] + 1]}, {"f": L(45), "pos": [HIDE[0] + 3.4, HIDE[1] + 0.8]}])], sfx=[E("pop_soft", 43, gain=-4), E("pop_b", 45)])
ROCKAT = (BABY[0] - 2.6, 2.2, BABY[1] + 0.1)
S("rock", at(47), "jungle", [], cam([BABY[0] - 2.5, 2.4, BABY[1]], [BABY[0] - 9, 3.4, BABY[1] + 6], push=0.18, fov=42),
  vfx=[BABYV("open")], sfx=[E("pop_c", 50)])
S("pulled", at(54), "jungle", [A("me", *ME, 80, "nervous", faces=[(57, "bigHappy")], prop="pliers", clips=[("reachForward", 55)])], med(2, 2.5, side=-2, dist=11, push=P),
  vfx=[BABYV("open"), CHAIR(), BAGV()], sfx=[E("pop", 58)])
S("gave", at(59), "jungle", [A("me", *ME, 80, "bigHappy", prop="lollipop", clips=[("presentPlate", 60)])], cam([2.5, 3.2, 2.7], [1.5, 3.6, 10], push=0.12),
  vfx=[BABYV(ST((0, "open"), (L(62), "happy"))), CHAIR()], sfx=[E("pop_b", 62)])
S("mistake", at(64), "jungle", [A("me", *ME, 20, "deadpan", faces=[(65, "blank")], prop="lollipop")], close(ME[0], ME[1], side=-1.2, push=0.05), vfx=[CHAIR(), BAGV()], sfx=[E("pop_soft_in")])

# ================================================================ 4. the queue and the T-rex (66-92)
S("queue", at(66), "jungle", [A("me", *ME, 140, "hollowShock", talk=False)], move([12, 4, -12], [-7, 6, 7], [-5, 5.5, 3], fov=52, target2=[16, 5, -16]),
  vfx=[CHAIR(), BAGV()] + QUEUE("open"), sound="whoosh", sfx=[E("whoosh_air"), E("crowd_murmur", dur="shot", gain=-12)])
S("mouths", at(71), "jungle", [], move([12, 4, -10], [-7, 5, 9], [-5, 5, 6], fov=48, target2=[16, 5, -16]), vfx=QUEUE("open"), sfx=[E("pop_c", 73), E("pop_c", 74)])
S("shook", at(75), "jungle", [A("me", *ME, 20, "hollowShock", faces=[(77, "scream")])], close(ME[0], ME[1], side=1.4, push=0.05, shake=RUMBLE(L(77), 40)), vfx=[CHAIR(), BAGV()], sfx=[E("rumble", 76, gain=-4)])
S("boom1", at(79), "jungle", [], move([TX, 12, TZ - 6], [-6, 3, 8], [-5, 4, 4], fov=55, shake=IMPACT(0)), vfx=QUEUE("open") + [REX(ST((0, "walk")), pos=[TX, 0, TZ - 12])], sound="hit", sfx=[E("stomp_heavy")])
S("boom2", at(80), "jungle", [], move([TX, 12, TZ], [-2, 3, 10], [-1, 3.5, 7], fov=52, shake=IMPACT(0)), vfx=QUEUE("panic") + [REX(ST((0, "walk")), pos=[TX, 0, TZ - 8])], sound="hit", sfx=[E("stomp_heavy")])
S("burst", at(81), "jungle", [], move([TX, 14, TZ + 4], [TX - 6, 2.5, TZ + 34], [TX - 4, 3.5, TZ + 26], fov=56, shake=RUMBLE(0, 30)),
  vfx=[REX(ST((0, "walk"), (L(84), "roar")), path=[{"f": 0, "pos": [TX, TZ - 12]}, {"f": L(85), "pos": [TX, TZ]}], yaw=None)], sound="whoosh", sfx=[E("rex_roar", 84), E("wind", 81, gain=-4)])
S("jaw", at(86), "jungle", [], cam([TX, 19, TZ + 22], [TX + 14, 17, TZ + 38], push=0.2, fov=42), vfx=[REX(ST((0, "pain")))], sfx=[E("sob", 87, gain=-4)])
S("arms", at(90), "jungle", [], cam([TX, 12, TZ + 8], [TX + 12, 11, TZ + 24], push=0.2, fov=42), vfx=[REX(ST((0, "pain")))], sfx=[E("pop_c", 91)])

# ================================================================ 5. three problems (93-110)
S("three", at(93), "jungle", [A("me", *ME, 20, "deadpan", faces=[(94, "worried")], clips=[("handUpQuick", 93)])], close(ME[0], ME[1], side=1.6, push=0.05), vfx=[CHAIR()], sfx=[E("pop_c", 93), E("pop_c", 94)])
S("hands", at(95), "jungle", [A("me", *ME, 20, "nervous", prop="drill", clips=[("presentPlate", 95)])], cam([ME[0] + 0.6, 3.4, ME[1] + 1.5], [ME[0] + 2.5, 4.0, ME[1] + 6.5], push=0.05, shake=TREMBLE(0, 30)), vfx=[CHAIR()], sfx=[E("chain_rattle", 96, gain=-6)])
S("faint", at(98), "jungle", [A("me", *ME, 20, "hollowShock", faces=[(99, "deadpan")], clips=[("sitLanded", 99)])], med(ME[0], ME[1], side=-3, push=P), vfx=[CHAIR()], sfx=[E("hit_low", 100), E("pop_soft", 101)])
S("scared", at(102), "jungle", [A("me", 1, -8.5, 180, "nervous", faces=[(106, "worried")], talk=False)], move([2, 12, -26], [7, 1, -1], [6, 1.2, -3.5], fov=60),
  vfx=[REX(ST((0, "pain")), pos=[TX, 0, TZ + 1])], sfx=[E("riser_fear", 103, gain=-6)])
S("cat", at(108), "jungle", [A("me", 1, -8.5, 180, "worried", talk=False)], move([TX, 18, TZ + 20], [-16, 6, -6], [-14, 7, -8], fov=50, target2=[TX, 16, TZ + 22]), vfx=[REX(ST((0, "pain")), pos=[TX, 0, TZ + 1])], sfx=[E("pop_c", 110, gain=-6)])

# ================================================================ 6. say aaah (111-127)
S("aaah", at(111), "jungle", [A("me", 1, -8.5, 180, "smug", faces=[(113, "nervous")], prop="flashlight", clips=[("presentPlate", 111)])], close(1, -8.5, side=1.4, dist=-7, push=0.05),
  vfx=[REX(ST((0, "pain")), pos=[TX, 0, TZ + 1])], sfx=[E("pop_soft_in")])
S("shedid", at(115), "jungle", [A("me", 1, -8.5, 180, "hollowShock", talk=False)], move([2, 5, -14], [18, 6, -2], [15, 5.5, -5], fov=52),
  vfx=[REX(ST((0, "pain"), (2, "low")), pos=[TX, 0, TZ + 1])], sound="whoosh", sfx=[E("metal_creak", 115, gain=-4), E("wind", 116, gain=-6)])
S("climbed", at(117), "jungle", [A("me", 1, -8.5, 180, "nervous", prop="flashlight", clips=[("walk", 117)], to=[1.5, -10.8])], move([2, 4, -13], [17, 6, -2], [14, 5, -5], fov=52),
  vfx=[REX(ST((0, "low")), pos=[TX, 0, TZ + 1])], sfx=[E("pop_soft", 118, gain=-4)])
BEAM = lambda f0=0, tgt=(-5, 3, -6): {"type": "beam", "pos": [0.9, 4.3, -1.2], "target": list(tgt), "f0": f0, "power": 28}
INSIDE_ME = lambda face, faces=(), clips=(), **k: A("me", 0, 0, 125, face, faces, clips, rise=[{"f": 0, "v": 1.5}], prop="flashlight", **k)
S("fish", at(123), "mouth", [INSIDE_ME("disgust", faces=[(126, "deadpan")])], cam([0, 6.2, -0.5], [5.2, 6.6, -4.4], push=0.12, fov=52),
  vfx=[{"type": "mouthInside", "pos": [0, 0, -2]}, BEAM(), steam(0, 3, -4, 16, "#a8c060", 5, 3, 0.14)], sound="whoosh", sfx=[E("transition"), E("mud_squelch", 124, gain=-4)])

# ================================================================ 7. drill, roar, snap (128-148)
S("drill", at(128), "mouth", [INSIDE_ME("nervous", faces=[(131, "scream")], clips=[("reachForward", 128)])], cam([-1.5, 5.4, -1.5], [5.2, 6.2, -4.6], push=0.1, fov=54, shake=TREMBLE(L(130), 20)),
  vfx=[{"type": "mouthInside", "pos": [0, 0, -2]}, BEAM(0, (-5, 3, -6)), {"type": "embers", "count": 60, "box": [1.5, 1.5, 1.5], "centre": [-4.8, 3.4, -5.5], "size": 0.12, "rise": 3}], sfx=[E("dental_drill", 129, dur=20), E("pop", 131)])
S("roared", at(134), "jungle", [], move([TX, 18, TZ + 22], [TX + 22, 6, TZ + 44], [TX + 18, 7, TZ + 38], fov=50, shake=RUMBLE(L(135), 30)),
  vfx=[REX(ST((0, "low"), (L(135), "roar")), pos=[TX, 0, TZ + 1])], sound="hit", sfx=[E("rex_roar", 135)])
S("panicked", at(137), "jungle", [], move([8, 5, -22], [-6, 5, 10], [-4, 5, 6], fov=52),
  vfx=[REX(ST((0, "roar")), pos=[TX, 0, TZ + 1]), TRIKE(TX + 18, TZ - 2, None, "panic", 0.8, path=[{"f": 0, "pos": [16, -12]}, {"f": 30, "pos": [6, -24]}])], sfx=[E("whoosh_quick", 138), E("stomp_heavy", 138, gain=-6)])
S("sat", at(140), "jungle", [], move([TX, 8, TZ - 18], [TX + 20, 4, TZ - 8], [TX + 17, 5, TZ - 10], fov=50, shake=IMPACT(L(142))),
  vfx=[REX(ST((0, "roar"), (L(142), "snap")), pos=[TX, 0, TZ + 1]), TRIKE(TX + 2, TZ - 20, 20, "sit", 0.8)], sound="hit", sfx=[E("hit_low", 142)])
S("snapped", at(145), "jungle", [], cam([TX, 9, -22], [TX + 14, 6, 4], push=0.2, fov=56, shake=IMPACT(L(147))),
  vfx=[REX(ST((0, "low"), (L(147), "snap")), pos=[TX, 0, TZ + 1])], sound="hit", sfx=[E("crunch", 147)])

# ================================================================ 8. the bone (149-172)
S("dark", at(149), "mouth", [INSIDE_ME("worried", faces=[(153, "hollowShock")])], cam([-2.5, 4.6, -2], [5.2, 6, -3.2], push=0.12, fov=54),
  vfx=[{"type": "mouthInside", "pos": [0, 0, -2], "glow": 0}, BEAM(0, (-5.5, 2.4, -4.5))], sfx=[E("drip", 150, gain=-6), E("pop_c", 155)])
S("pulled2", at(159), "mouth", [INSIDE_ME("grittedAngry", faces=[(164, "scream")], clips=[("reachForward", 160)], pos=[-2.2, -1.5])], cam([-3.5, 4.4, -2.5], [4.6, 5.8, -5], push=0.08, fov=54, shake=TREMBLE(0, 40)),
  vfx=[{"type": "mouthInside", "pos": [0, 0, -2], "glow": 0, "boneOut": L(167)}, BEAM(0, (-5.5, 2.4, -4.5))], sfx=[E("stone_creak", 160, gain=-6), E("pop", 167)])
S("pop", at(172), "jungle", [], cam([TX, 9, -20], [TX + 17, 9, -1], push=0.1, fov=54, shake=IMPACT(0)),
  vfx=[REX(ST((0, "low"), (2, "spit")), pos=[TX, 0, TZ + 1])], sound="hit", sfx=[E("pop")])

# ================================================================ 9. spat out, smiled, bowed (173-200)
FLY = [{"f": 0, "pos": [TX, TZ + 24]}, {"f": 14, "pos": [1, -5]}]
S("spat", at(173), "jungle", [A("me", 1, -5, 0, "scream", faces=[(176, "hollowShock")], clips=[("armsUp", 173)], path=FLY, rise=[{"f": 0, "v": 9}, {"f": 7, "v": 11}, {"f": 14, "v": 0}])],
  move([1, 6, -10], [10, 4, 6], [8, 4, 2], fov=54), vfx=[REX(ST((0, "spit")), pos=[TX, 0, TZ + 1])], sound="whoosh", sfx=[E("spit", 173), E("hit_low", 176)])
S("smiled", at(177), "dusk", [], cam([TX, 18, TZ + 22], [TX - 10, 17, TZ + 36], push=0.2, fov=42), vfx=[REX(ST((0, "smile")), pos=[TX, 0, TZ + 1])], sfx=[E("bell_pop", 178, gain=-6)])
S("thought", at(179), "dusk", [A("me", 1, -5, 180, "blank", faces=[(184, "bigHappy")], talk=False)], move([TX, 14, TZ + 22], [-8, 2.5, 3], [-6, 3, 1], fov=52, target2=[1, 6, -8]),
  vfx=[REX(ST((0, "smile")), pos=[TX, 0, TZ + 1])], sfx=[E("pop_b", 184)])
S("bowed", at(188), "dusk", [A("me", 1, -5, 180, "bigHappy", faces=[(191, "laugh")], clips=[("armsUp", 191)], talk=False)], move([4, 6, -18], [-22, 14, 18], [-18, 16, 12], fov=52),
  vfx=[REX(ST((0, "smile"), (L(190), "bow")), pos=[TX, 0, TZ + 1]), TRIKE(14, -18, -100, "bow", 0.85), TRIKE(-12, -20, 100, "bow", 0.8), BABYV("bow", (6, -8), -120), SAURO(30, -40, -130, 0.6, "bow"), SAURO(-34, -46, 140, 0.55, "bow")],
  sound="whoosh", sfx=[E("crowd_cheer", 190, dur="shot", gain=-8), E("fanfare", 191, gain=-6)])
S("filled", at(192), "dusk", [A("me", TX + 2.5, -9, 180, "nervous", faces=[(196, "smug")], prop="coin", clips=[("reachForward", 194)])], cam([TX + 1, 3.6, -12], [TX + 11, 5.5, -1], push=0.08, fov=50),
  vfx=[REX(ST((0, "low")), pos=[TX, 0, TZ + 1], goldTooth=True, goldFrom=L(199))], sfx=[E("money", 199), E("bell_pop", 200, gain=-4)])
S("home", at(201), "dusk", [A("me", 0, 2, 20, "bigHappy", faces=[(205, "scream")], clips=[("wave", 201)], talk=False)], med(0, 2, side=3, dist=12, push=0.3, shake=IMPACT(L(205))),
  vfx=[XRAY(pos=[-3, 0, -1], flash=L(205)), CHAIR(), {"type": "timeflash", "pos": [0, 4, 2], "f0": L(205) + 2, "size": 14}, REX(ST((0, "smile")), pos=[TX, 0, TZ])], sound="whoosh", sfx=[E("riser_burst", 205), E("riser", 203, gain=-6)])

# ================================================================ 10. the museum (208-233)
MU = (0, -4)
SKULL = lambda: {"type": "dino", "kind": "trex", "skull": True, "goldTooth": True, "pos": [MU[0], 3.2, MU[1]], "yaw": 20, "scale": 0.5}
PED = props(dict(shape="box", pos=[MU[0], 1.6, MU[1] - 1.5], size=[6.5, 3.2, 4.5], color="#2a2a30"), dict(shape="box", pos=[MU[0], 0.05, MU[1] + 2.4], size=[3, 0.1, 1.2], color="#c8b890"))
S("scientists", at(208), "museum", [A("scientist", -2.7, 1.5, 20, "worried", faces=[(211, "nervous")], clips=[("grabHead", 211)]), A("scientist2", 2.7, 1.5, -20, "blank", faces=[(212, "hollowShock")], talk=False)],
  med(0, 0.5, side=0.5, dist=14, h=5.2, ty=4.4, push=0.25), vfx=[SKULL(), PED], sound="whoosh", sfx=[E("transition"), E("crowd_murmur", dur="shot", gain=-10)])
S("skull", at(213), "museum", [], cam([MU[0], 3.8, MU[1] + 1], [MU[0] + 6.5, 4.6, MU[1] + 5], push=0.3, fov=40), vfx=[SKULL(), PED], sfx=[E("bell_pop", 218), E("riser", 213, gain=-8)])
S("never", at(220), "museum", [A("me", 3.5, 3, -15, "nervous", faces=[(224, "worried")]), A("scientist", -3.2, 1.0, 25, "blank", talk=False)], med(1.5, 2.5, side=2, dist=12, push=P), vfx=[SKULL(), PED], sfx=[E("pop_soft_in")])
S("accidentally", at(226), "museum", [A("me", 3.5, 3, -15, "smug", faces=[(228, "nervous")])], close(3.5, 3, side=-1.4, push=0.05, shake=TREMBLE(L(229), 10)), vfx=[SKULL(), PED], sfx=[E("pop_b", 228)])
S("end", at(231), "jungle", [], move([10, 5, -12], [-8, 3, 14], [-4, 8, 8], fov=52, ease="easeInQuad", target2=[14, 6, -16]),
  vfx=[CHAIR(), BAGV()] + QUEUE("open") + [REX(ST((0, "open")), pos=[26, 0, -52], yaw=-30)], sound="whoosh", sfx=[E("riser", 231, gain=-4)])
S("dinosaurs", 0, "jungle", [], move([10, 8, -14], [-16, 18, 30], [-14, 20, 26], fov=50), vfx=[CHAIR(), BAGV()] + QUEUE("open") + [REX(ST((0, "roar")), pos=[26, 0, -52], yaw=-30)], cueSound=0, sound="hit", sfx=[E("rex_roar"), E("hit_low")])
shots[-1].pop("cue")

for i, s in enumerate(shots):
    if "cue" not in s: continue
    nxt = shots[i + 1].get("cue", len(W) - 1) if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/dino-dentist.wav", "names": ["Triceratops", "Tyrannosaurus", "X-ray"], "sfx": ["click"], "endHoldFrames": 48,
         "soundWords": [{"afterWord": 233, "text": "DINOSAURS."}], "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
