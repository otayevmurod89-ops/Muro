"""Writes story.json for 'I OPENED A CAR WASH FOR DINOSAURS'. 9:16 (1080x1920), ~44.5 s.
Hook: a muddy T-rex's open jaws over me in a bubble bath, three cuts in two seconds; the last words
"...a car wash for" loop back into "Dinosaurs almost ate me". Daylight jungle, golden-hour ending.
usage: python3 projects/dino-carwash/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

BAY = {"width": 24, "depth": 16, "height": 10, "wall": "#e8eef2", "wallDark": "#c8d0d8", "mortar": "#d0d8e0", "brickRows": 18, "tile": "#2a6ab0", "tileDark": "#1e4f88",
       "tileBand": [0, 3.6], "stoneBand": None, "floor": "#9aa2aa", "floorDark": "#6a727a", "ceiling": "#f2f4f6",
       "window": {"z": -1.5, "width": 5, "y0": 3, "y1": 8.6, "glow": 0.6, "sky": "#e8f0f8"}, "table": None, "chairs": []}
BRIGHT = {"post": {"toneMapping": "none", "exposure": 1.32, "bloom": {"strength": 0.32, "radius": 0.7, "threshold": 0.9}, "ao": {"radius": 1.6, "intensity": 1.0}, "grade": {"saturation": 1.1, "contrast": 1.04, "lift": [0.02, 0.03, 0.02], "gain": [1.02, 1.01, 0.96], "gamma": 1, "vignette": 0.1}}}
DUSKB = {"post": {"toneMapping": "none", "exposure": 1.25, "bloom": {"strength": 0.45, "radius": 0.8, "threshold": 0.88}, "ao": {"radius": 1.6, "intensity": 1.1}, "grade": {"saturation": 1.1, "contrast": 1.05, "lift": [0.02, 0.0, 0.03], "gain": [1.05, 0.98, 0.93], "gamma": 1, "vignette": 0.12}}}
SCENES = {
    "bay":    dict(set="kitchen", setParams=BAY, look="INTERIOR_NEUTRAL", shadow={"focus": [0, 0, -2], "extent": 14}),
    "jungle": dict(set="jungle", setParams={"keepOut": [[2, -38, 16], [-12, -20, 10], [12, -18, 9]]}, look="JUNGLE_DAY", lookOverrides=BRIGHT, shadow={"focus": [0, 0, -12], "extent": 36}),
    "dusk":   dict(set="jungle", setParams={"evening": True, "keepOut": [[2, -38, 16], [-12, -20, 10], [12, -18, 9]]}, look="JUNGLE_DUSK", lookOverrides=DUSKB, shadow={"focus": [0, 0, -12], "extent": 36}),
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

# ---------------------------------------------------------------- the things
MUD = {"back": "#8a6a46", "belly": "#a88a62", "stripe": "#5e4a32"}
TX, TZ = 2, -40          # T-rex body; its head is ~22 forward (+z) and ~19 up at scale 0.95
def REX(states=(("idle", 0),), pos=None, yaw=0, mud=True, **k):
    d = {"type": "dino", "kind": "trex", "pos": list(pos or [TX, 0, TZ]), "yaw": yaw, "scale": 0.95, "states": [{"f": f, "v": v} for v, f in states], **k}
    if mud: d["colors"] = MUD
    return d
def TRIKE(x, z, yaw, state="idle", mud=False, scale=0.75, **k):
    d = {"type": "dino", "kind": "trike", "pos": [x, 0, z], "yaw": yaw, "scale": scale, "states": [{"f": 0, "v": state}] if isinstance(state, str) else state, **k}
    if mud: d["colors"] = MUD
    return d
def SAURO(x, z, yaw, state="idle", mud=False, scale=0.7, **k):
    d = {"type": "dino", "kind": "sauro", "pos": [x, 0, z], "yaw": yaw, "scale": scale, "states": [{"f": 0, "v": state}] if isinstance(state, str) else state, **k}
    if mud: d["colors"] = MUD
    return d
SPRAY = lambda frm, d, length=5, f0=0, f1=10 ** 6: {"type": "hoseSpray", "from": list(frm), "dir": list(d), "length": length, "f0": f0, "f1": f1}
BUB = lambda area=(-8, -16, 8, 2), top=12, n=80, f0=-60, size=0.4, mode="float", **k: {"type": "bubbles", "mode": mode, "area": list(area), "top": top, "count": n, "f0": f0, "size": size, **k}
FOAM = lambda pts, f0=-60: {"type": "foam", "pts": [list(p) for p in pts], "f0": f0}
POOL = lambda x, z, r=7: {"type": "mudPool", "pos": [x, 0, z], "radius": r}
FLASH = lambda pos, f0=-3, size=2.5, dur=5: {"type": "timeflash", "pos": list(pos), "f0": f0, "size": size, "dur": dur}
GUN = dict(prop="sprayGun")
ME_BATH = (0.6, -7.0)

# ================================================================ HOOK (0-7): jaws over the bubble bath
ME_BATH = (0.6, -8.0)
BATH = lambda: [POOL(0.6, -8.0, 4.5), FOAM([(0.6, 0.4, -8.0, 2.4), (-0.8, 0.3, -7.2, 1.4), (2.0, 0.3, -7.6, 1.2)])]
S("jaws", at(0), "jungle", [A("me", *ME_BATH, 10, "scream", talk=False, clips=[("armsUp", AT(0))], rise=[{"f": 0, "v": -1.2}])],
  cam([1.0, 7.6, -10.0], [-0.6, 4.4, 3.6], push=0.1, fov=56, shake=RUMBLE(0, 24)),
  vfx=[REX((("open", 0), ("roar", 14)), pos=[TX, 0, TZ + 8])] + BATH() + [BUB((-6, -14, 6, -4), 11, 60)],
  sound="hit", sfx=[E("rex_roar"), E("hit_low")])
S("ate", at(2), "jungle", [A("me", *ME_BATH, 0, "hollowShock", faces=[(6, "scream")], talk=False, clips=[("tremble", AT(0))], rise=[{"f": 0, "v": -1.2}])],
  close(0.6, -8.0, side=1.2, dist=7.2, y=-1.2, push=0.06, shake=TREMBLE(0, 30)),
  vfx=BATH() + [BUB((-4, -12, 4, -5), 7, 50, size=0.35)], sfx=[E("whoosh_short"), E("pop_b", 6)])
S("bath", at(5), "jungle", [A("me", *ME_BATH, 60, "scream", talk=False, rise=[{"f": 0, "v": -1.2}])],
  cam([1.0, 7.0, -14.0], [-14.0, 5.0, -4.0], push=0.12, fov=50, shake=IMPACT(L(7))),
  vfx=[REX((("open", 0),), pos=[TX, 0, TZ + 8])] + BATH() + [BUB((-8, -18, 6, -2), 12, 90)],
  sfx=[E("growl", 6, gain=-4), E("pop_c", 7)])

# ================================================================ 1. the car wash and the explosion (8-25)
S("carwash", at(8), "bay", [A("me", 4.2, -1.2, -100, "bigHappy", faces=[(12, "smug")], clips=[("reachForward", AT(0))], **GUN)],
  cam([1.6, 3.4, -1.4], [-6.0, 5.6, 5.4], push=0.22, fov=50, whip=-8),
  vfx=[{"type": "car", "pos": [-1, 0, -2], "yaw": 10}, {"type": "washBay", "pos": [-1, 0, -2.5]}, SPRAY([2.0, 3.9, -1.4], [-1, -0.35, -0.1], 3.0), FOAM([(-1, 3.2, -1, 1.0), (-1, 3.0, 1.5, 0.9), (-2.6, 2.0, 0, 0.7)]),
       BUB((-6, -6, 6, 4), 8, 50, size=0.3)], sound="whoosh", sfx=[E("transition"), E("hose_spray", dur="shot", gain=-6), E("pop_b", 12)])
S("washer", at(14), "bay", [A("me", 3.4, 0.6, 10, "smug", faces=[(18, "worried")], talk=False)],
  cam([1.4, 3.2, -0.6], [-4.0, 4.6, 7.8], push=0.2, fov=46, shake=TREMBLE(L(18), 40)),
  vfx=[{"type": "pressureWasher", "pos": [-1.0, 0, -2.4], "yaw": 30, "explode": L(20) + 2}, {"type": "car", "pos": [6.5, 0, -4], "yaw": -20}], sfx=[E("engine_idle", dur="shot", gain=-8), E("metal_creak", 18, gain=-4)])
S("exploded", at(20), "bay", [A("me", 2.2, 1.2, 30, "scream", clips=[("armsUp", AT(2))], talk=False)],
  cam([0.8, 3.0, -0.6], [5.5, 4.0, 7.0], push=0.06, fov=48, shake=IMPACT(2)),
  vfx=[{"type": "pressureWasher", "pos": [-1.0, 0, -2.4], "yaw": 30, "explode": 2}], sound="hit", sfx=[E("cannon_boom"), E("hit_low")])
S("boom", at(21), "bay", [A("me", 0.6, 0.0, 20, "scream", clips=[("armsUp", AT(0))], rise=[{"f": 0, "v": 0}, {"f": 12, "v": 3.0}], talk=False)],
  med(0.6, 0.0, side=2.0, dist=11.5, h=5.4, ty=5.0, push=0.3, shake=IMPACT(0)), vfx=[FLASH([0.6, 5, 0.4], f0=14, size=3, dur=5)],
  sound="hit", sfx=[E("zap", 21), E("riser_burst", 22, lead=0.4)])
S("years", at(22), "jungle", [], move([0, 6, -22], [-18, 40, 14], [-12, 22, 8], fov=48, target2=[0, 8, -24], ease="easeOutCubic"),
  vfx=[REX((("walk", 0),), pos=[TX, 0, TZ - 4], mud=True), SAURO(-14, -22, 60, "walk", mud=True), TRIKE(12, -18, -100, "idle", mud=True), FLASH([-6, 18, -2], f0=-2, size=4, dur=6)],
  sound="whoosh", sfx=[E("transition"), E("whoosh_air"), E("rex_roar", 24, gain=-14)])

# ================================================================ 2. the mud swamp (26-46)
S("landed", at(26), "jungle", [A("me", 0.6, -4.0, 15, "hollowShock", faces=[(30, "disgust")], clips=[("sitLanded", 27)], rise=[{"f": 0, "v": 9}, {"f": L(27) + 4, "v": -0.6}], talk=False)],
  cam([0.6, 2.6, -4.0], [3.0, 4.2, 5.6], push=0.12, fov=48, shake=IMPACT(L(27) + 4)),
  vfx=[POOL(0.6, -4.0, 5), {"type": "beans", "mode": "blast", "count": 80, "from": [0.6, 0.6, -4.0], "dir": [0, 1, 0.2], "speed": 0.35, "spread": 1.6, "ground": 0, "f0": L(27) + 4, "size": 0.22, "color": "#4a3622"},
       FLASH([0.6, 6, -4], f0=L(27) - 3, size=1.6, dur=4)], sound="hit", sfx=[E("mud_squelch", 27), E("splat", 28)])
S("dirty", at(32), "jungle", [A("me", 0.6, -2.0, 180, "disgust", talk=False, clips=[("sitLanded", AT(0))], rise=[{"f": 0, "v": -0.6}])],
  cam([0, 8, -20], [6.0, 4.6, 6.0], push=0.12, fov=50),
  vfx=[POOL(0.6, -2.0, 5), POOL(-10, -18, 8), POOL(10, -16, 7), TRIKE(10, -16, -110, "idle", mud=True), SAURO(-11, -22, 40, "idle", mud=True), REX((("idle", 0),), pos=[TX + 1, 0, TZ - 6])],
  sfx=[E("mud_squelch", 33, gain=-6), E("growl", 35, gain=-10)])
S("best", at(37), "jungle", [A("me", 0.6, -2.0, 160, "smug", faces=[(41, "happyArcs")], clips=[("raiseRight", 39)], **GUN)],
  close(0.6, -2.0, side=1.4, dist=-7.4, push=0.07), vfx=[POOL(0.6, -1.0, 4)], sfx=[E("pop_soft_in"), E("click", 40), E("pop_b", 43)])
S("washed", at(44), "jungle", [A("me", 6.0, -6.0, -125, "bigHappy", clips=[("reachForward", AT(0))], **GUN)],
  cam([1.0, 5.0, -13.0], [20.0, 6.0, -2.0], push=0.15, fov=46),
  vfx=[TRIKE(0, -14, 70, "idle", mud=True), POOL(0, -14, 7), SPRAY([4.6, 4.1, -7.0], [-0.8, 0.05, -0.6], 5.0)], sfx=[E("hose_spray", dur="shot", gain=-4)])

# ================================================================ 3. triceratops, the long neck, the ladder (47-65)
S("trike", at(47), "jungle", [A("me", 6.0, -6.0, -125, "laugh", clips=[("reachForward", AT(0))], **GUN)],
  cam([0, 6.0, -13.0], [20.0, 6.4, -1.0], push=0.15, fov=46),
  vfx=[TRIKE(0, -14, 70, [{"f": 0, "v": "idle"}, {"f": L(49), "v": "sit"}]), SPRAY([4.6, 4.1, -7.0], [-0.8, 0.1, -0.6], 5.0), FOAM([(-1, 8.6, -14, 1.6), (-3, 8, -14.5, 1.3), (1, 7.6, -13.2, 1.2)], f0=-10),
       BUB((-6, -20, 6, -8), 12, 70), POOL(0, -14, 7)], sfx=[E("hose_spray", dur="shot", gain=-6), E("goat", 49, gain=-12), E("pop_b", 50)])
S("horns", at(51), "jungle", [], cam([4.0, 5.4, -9.0], [11.0, 6.0, -1.5], push=0.08, fov=42),
  vfx=[TRIKE(0, -14, 40, "sit"), BUB((-5, -12, 6, -2), 10, 60, size=0.35), FOAM([(-1, 8.6, -14, 1.4)])], sfx=[E("bell_pop", 52, gain=-4), E("pop_c", 54)])
SN = (-2, -18)
S("neck", at(55), "jungle", [A("me", 3.6, -5.0, -150, "worried", faces=[(58, "nervous")], talk=False, **GUN)],
  cam([-1, 16, -12], [7.0, 2.2, 3.0], push=0.12, fov=54),
  vfx=[SAURO(*SN, 40, "idle", mud=True), {"type": "ladder", "pos": [3.2, 0, -6.8], "yaw": -150, "height": 22, "lean": 10}], sfx=[E("metal_creak", 59, gain=-6), E("pop_soft", 60)])
S("ladder", at(61), "jungle", [A("me", 2.2, -4.6, -150, "nervous", faces=[(64, "worried")], clips=[("reachForward", AT(0))], rise=[{"f": 0, "v": 17.5}], contactShadow=0, talk=False, **GUN)],
  move([2.6, 4, -6], [12, 3, 10], [12, 22, 10], fov=52, target2=[0, 20, -10], ease="easeInOutQuad"),
  vfx=[SAURO(*SN, 40, "idle", mud=True), {"type": "ladder", "pos": [3.2, 0, -6.8], "yaw": -150, "height": 22, "lean": 10}, SPRAY([1.4, 20.8, -6.2], [-0.5, 0.0, -0.8], 4.5, f0=L(63))],
  sfx=[E("whoosh_quick", 62), E("wind", dur="shot", gain=-12), E("hose_spray", 63, gain=-8)])

# ================================================================ 4. the T-rex (66-87)
S("showed", at(66), "jungle", [A("me", 4.0, -3.0, -170, "hollowShock", talk=False, **GUN)],
  cam([2, 12, -22], [7.0, 3.2, 6.0], push=0.12, fov=50, shake=RUMBLE(0, 50)),
  vfx=[REX((("walk", 0), ("roar", 36)), pos=[TX, 0, TZ], path=[{"f": 0, "pos": [TX, TZ - 14]}, {"f": 36, "pos": [TX, TZ]}], yaw=None), TRIKE(-8, -10, 110, "panic")],
  sound="whoosh", sfx=[E("stomp_heavy", 67), E("stomp_heavy", 69), E("riser_fear", 66, gain=-8)])
S("muddy", at(71), "jungle", [], cam([TX, 18.5, TZ + 21], [TX + 9, 15, TZ + 34], push=0.06, fov=40), vfx=[REX((("idle", 0),))], sound="hit", sfx=[E("mud_squelch", 71), E("hit_low", gain=-6)])
S("grumpy", at(72), "jungle", [], cam([TX, 18.5, TZ + 21], [TX - 10, 17, TZ + 33], push=0.06, fov=40, shake=IMPACT(0)), vfx=[REX((("snap", 0),))], sound="hit", sfx=[E("growl"), E("hit_low", gain=-6)])
S("hungry", at(73), "jungle", [A("me", 1.0, -12.0, 180, "scream", clips=[("tremble", AT(0))], talk=False, **GUN)],
  cam([1.6, 8, -18], [-3.4, 4.2, -2.0], push=0.1, fov=52, shake=RUMBLE(2, 30)), vfx=[REX((("roar", 0),))], sound="hit", sfx=[E("rex_roar"), E("hit_low")])
S("mouth", at(75), "jungle", [A("me", 1.0, -9.0, 180, "hollowShock", faces=[(77, "nervous")], talk=False, **GUN)],
  cam([1.4, 5.0, -12.0], [-4.6, 4.0, -1.4], push=0.08, fov=50), vfx=[REX((("idle", 0), ("open", L(75))), pos=[TX, 0, TZ + 8])], sfx=[E("growl", 75, gain=-6)])
S("soap", at(78), "jungle", [A("me", 1.0, -9.0, 180, "grittedAngry", faces=[(83, "smug")], prop="soapBottle", clips=[("castForward", 80)], talk=False)],
  cam([1.2, 4.6, -12.6], [6.0, 4.2, -2.6], push=0.08, fov=50),
  vfx=[REX((("open", 0),), pos=[TX, 0, TZ + 8]), FOAM([(1.6, 5.6, -15.4, 1.6)], f0=L(81)), BUB((-2, -18, 4, -12), 9, 40, size=0.3, f0=L(81))], sfx=[E("squeeze", 80), E("splat", 82), E("pop_c", 83)])
S("sneezed", at(84), "jungle", [A("me", 1.0, -6.0, 180, "scream", clips=[("armsUp", AT(8))], talk=False)],
  cam([2, 15, -20], [14, 5, 8], push=0.1, fov=50, shake=IMPACT(L(85) + 4)),
  vfx=[REX((("idle", 0), ("spit", L(85))), pos=[TX, 0, TZ]), {"type": "bubbles", "mode": "burst", "from": [2, 19, -18], "speed": 0.6, "count": 200, "size": 0.55, "f0": L(85) + 2}],
  sound="hit", sfx=[E("sneeze", 85), E("pop", 86), E("whoosh_air", 86)])

# ================================================================ 5. bubble rain and the foam party (88-102)
S("rained", at(88), "jungle", [A("me", 1.0, -4.0, 20, "bigHappy", faces=[(91, "laugh")], clips=[("cheerLoop", 89)])],
  cam([0, 9, -14], [4.0, 3.0, 6.0], push=0.12, fov=54),
  vfx=[BUB((-18, -30, 18, 6), 26, 300, mode="rain", f0=-20, size=0.5), SAURO(-12, -22, 40, "idle"), TRIKE(9, -14, -110, "sit")], sfx=[E("pop_soft", 89), E("pop_b", 91), E("bell_pop", 92, gain=-8)])
S("foam", at(94), "jungle", [A("me", 9.0, -6.0, -110, "laugh", clips=[("cheerLoop", AT(0))])],
  cam([0, 4, -12], [6.0, 5.0, 5.0], push=0.2, fov=52),
  vfx=[TRIKE(0, -12, 90, [{"f": 0, "v": "panic"}], path=[{"f": 0, "pos": [-14, -12]}, {"f": 60, "pos": [4, -12]}]), {"type": "dino", "kind": "trike", "baby": True, "scale": 0.3, "pos": [-2, 0, -6], "yaw": 80, "states": [{"f": 0, "v": "walk"}],
       "path": [{"f": 0, "pos": [-10, -6]}, {"f": 60, "pos": [2, -6]}]},
       FOAM([(-6, 0.3, -10, 2.6), (-1, 0.3, -12, 2.4), (3, 0.3, -9, 2.2), (-3, 0.3, -6, 1.8), (2, 0.3, -5, 1.6)]), BUB((-10, -18, 10, 0), 14, 140, size=0.45)],
  sfx=[E("stomp_heavy", 96, gain=-6), E("crowd_laugh", 98, gain=-12), E("pop_c", 100)])

# ================================================================ 6. golden hour: the guard, the line, the loop (103-124)
BAYJ = {"type": "washBay", "pos": [-2, 0, -8], "yaw": 90, "scale": 2.2}
S("guards", at(103), "dusk", [A("me", 6.0, 1.0, -20, "smug", faces=[(108, "happyArcs")], **GUN)],
  cam([5, 9, -18], [2.0, 5.0, 9.0], push=0.15, fov=52),
  vfx=[REX((("idle", 0), ("smile", 20)), pos=[16, 0, -40], yaw=-25, mud=False), BAYJ, TRIKE(-4, -8, 90, "idle"), FOAM([(-4, 0.3, -8, 2.0)]), BUB((-10, -14, 6, -2), 12, 60)],
  sound="whoosh", sfx=[E("transition"), E("hose_spray", dur="shot", gain=-12)])
S("line", at(110), "dusk", [], cam([6, 12, -18], [10.0, 6.0, 8.0], push=0.12, fov=52, shake=IMPACT(L(112))),
  vfx=[REX((("idle", 0), ("roar", L(111))), pos=[16, 0, -40], yaw=-25, mud=False), BAYJ, TRIKE(-4, -8, 90, "idle"), TRIKE(-12, -2, 30, "idle", mud=True),
       {"type": "dino", "kind": "trike", "baby": True, "scale": 0.3, "pos": [4, 0, -2], "yaw": 200, "states": [{"f": 0, "v": "walk"}, {"f": L(112), "v": "panic"}],
        "path": [{"f": 0, "pos": [6, 0]}, {"f": L(112), "pos": [3, -3]}, {"f": L(112) + 20, "pos": [9, 4]}]}],
  sfx=[E("rex_roar", 111, gain=-6), E("pop_c", 113)])
S("believe", at(114), "dusk", [A("me", 3.0, -1.0, 160, "nervous", faces=[(118, "laugh")], **GUN)],
  close(3.0, -1.0, side=1.6, dist=-7.4, push=0.07), vfx=[BUB((-2, -6, 6, 2), 9, 50, size=0.35)], sfx=[E("pop_soft_in")])
S("loop", at(119), "dusk", [A("me", 3.0, -1.0, 10, "bigHappy", clips=[("raiseRight", AT(4))], **GUN)],
  move([3, 4.6, -1], [3.6, 5.0, 6.5], [6, 13, 16], fov=50, ease="easeInQuad", target2=[3, 9, -16]),
  vfx=[REX((("idle", 0),), pos=[16, 0, -40], yaw=-25, mud=False), BAYJ, TRIKE(-4, -8, 90, "idle"), SAURO(-14, -24, 50, "idle"), FOAM([(-4, 0.3, -8, 2.0)]), BUB((-12, -20, 10, 4), 16, 120)],
  sfx=[E("riser", 123, lead=0.9, gain=-4)])

# two faces per actor in longer shots, so nobody holds one look
for i, s in enumerate(shots):
    nxt = shots[i + 1]["cue"] if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/dino-carwash.wav", "width": 1080, "height": 1920, "names": [], "sfx": [], "endHoldFrames": 2, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
