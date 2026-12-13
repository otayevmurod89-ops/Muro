"""Writes story.json for 'I OPENED A PIZZA SHOP IN ANCIENT ROME...'. Shots are listed in order with the word index they start on.
usage: python projects/rome-pizza/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

# ---------------------------------------------------------------- looks: bright day -> dusk at the Colosseum -> torch-lit night -> warm late afternoon coda
BLUE_SKY = {"top": "#4f86d8", "horizon": "#b4d2f4", "gradientHeight": 0.5, "haze": "#e2edf9", "hazeHeight": 0.06, "cloudLight": "#ffffff", "cloudDark": "#aebcd8", "cloudCover": 0.36, "cloudScale": 1.3, "cloudSeed": 5}
DAY = {"sky": BLUE_SKY, "fog": {"color": "#dfe4ee", "density": 0.003},
       "lights": {"hemi": {"sky": "#e8e2f0", "ground": "#9a8a76", "intensity": 0.85}, "key": {"color": "#ffe6c4", "intensity": 2.7, "from": [0.5, 0.62, 0.62], "shadow": True}}}
DUSK = {"sky": {"top": "#6f6aa8", "horizon": "#f2a27a", "gradientHeight": 0.55, "haze": "#f0b08c", "hazeHeight": 0.06, "cloudLight": "#ffd0b0", "cloudDark": "#8a6a94", "cloudCover": 0.45, "cloudScale": 1.2, "cloudSeed": 4},
        "fog": {"color": "#e0a890", "density": 0.003},
        "lights": {"hemi": {"sky": "#d8a6a8", "ground": "#5a3a34", "intensity": 1.15}, "key": {"color": "#ffc89a", "intensity": 2.8, "from": [0.45, 0.4, 0.8], "shadow": True}}}
NIGHT_POST = {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.36, "radius": 0.8, "threshold": 0.92}, "ao": {"radius": 1.5, "intensity": 1}, "grade": {"saturation": 1.0, "contrast": 1.0, "lift": [0, 0, 0], "gain": [1.0, 0.97, 0.95], "gamma": 1, "vignette": 0}}
NIGHT_L = {"post": NIGHT_POST, "lights": {"hemi": {"sky": "#8a6a70", "ground": "#2a1a18", "intensity": 2.3}, "key": {"color": "#ffd8c0", "intensity": 3.4, "from": [0.25, 0.55, 0.9], "shadow": True}}}
SHOP_L = {"lights": {"hemi": {"sky": "#f6efe6", "ground": "#8a7a70", "intensity": 2.0}, "key": {"color": "#fff2e2", "intensity": 1.9, "from": [0.5, 0.8, 0.7], "shadow": True}}}
LATE = {"sky": {**BLUE_SKY, "top": "#5a7cc0", "horizon": "#f4c8a0", "haze": "#f6d8bc", "cloudLight": "#fff0dc", "cloudDark": "#c8a8b0"}, "fog": {"color": "#efd2b8", "density": 0.003},
        "lights": {"hemi": {"sky": "#f0d8c4", "ground": "#8a7462", "intensity": 1.0}, "key": {"color": "#ffcf9e", "intensity": 3.0, "from": [0.5, 0.45, 0.7], "shadow": True}}}

# ---------------------------------------------------------------- places
PIZZERIA = {"chairs": [], "table": None, "wall": "#f4ece0", "wallDark": "#e0d4c2", "mortar": "#d8ccba", "tile": "#b8322a", "tileDark": "#8e241e", "tileBand": [7.6, 8.4],
            "stoneBand": None, "floor": "#d8d0c4", "floorDark": "#b8ae9e", "ceiling": "#f6f2ec"}
STREET = {"houses": {"sides": ["left", "right"], "rightX": 18}}
COL_IN = {"view": "inside"}
VALLEY = {"view": "outside", "hill": None, "cliffZ": -400, "mouthX": 400, "trees": [[-30, 18], [-24, 40], [22, 24], [-42, 60], [44, 36], [-12, 80], [30, 90]], "boulders": [[-16, 10, 2.2], [14, 16, 1.6]]}
SCENES = {
    "pizzeria": dict(set="kitchen", setParams=PIZZERIA, look="INTERIOR_NEUTRAL", lookOverrides=SHOP_L, shadow={"focus": [-3, 3, -4], "extent": 26}),
    "market":   dict(set="romeStreet", setParams=STREET, look="DAY_SUN", lookOverrides=DAY, shadow={"focus": [0, 0, -8], "extent": 50}),
    "colOut":   dict(set="colosseum", setParams={"view": "outside"}, look="DAY_SUN", lookOverrides=DUSK, shadow={"focus": [0, 0, -20], "extent": 90}),
    "arena":    dict(set="colosseum", setParams={"view": "inside", "torches": True, "cheer": 0.6}, look="NIGHT_EMBER", lookOverrides=NIGHT_L, shadow={"focus": [0, 0, 0], "extent": 45}),
    "country":  dict(set="cave", setParams=VALLEY, look="DAY_SUN", lookOverrides=LATE, shadow={"focus": [0, 0, 20], "extent": 70}),
}

# ---------------------------------------------------------------- set dressing
def boxes(x, y, z, n=4, rot=8): return [dict(shape="box", pos=[x, y + 0.17 + i * 0.36, z], size=[2.3, 0.34, 2.3], color="#cfa66a", rotY=(i * 37 % 11 - 5) * rot / 5) for i in range(n)]
PIZZERIA_DRESS = [dict(shape="box", pos=[-3, 1.0, -7], size=[12, 2.0, 2.4], color="#2a2a30"), dict(shape="box", pos=[-3, 2.05, -7], size=[12.2, 0.15, 2.6], color="#b8322a"),
                  dict(shape="box", pos=[3, 9.4, -10.6], size=[9, 1.6, 0.2], color="#b8322a"), dict(shape="box", pos=[3, 9.4, -10.45], size=[8, 0.5, 0.1], color="#f4ece0"),
                  dict(shape="box", pos=[-9, 6.5, -10.5], size=[4, 3, 0.2], color="#2a2a30"), dict(shape="box", pos=[-9, 6.5, -10.38], size=[3.4, 0.2, 0.05], color="#f2cf6a"),
                  dict(shape="box", pos=[-9, 7.4, -10.38], size=[3.4, 0.2, 0.05], color="#f4ece0"), dict(shape="box", pos=[-9, 5.6, -10.38], size=[3.4, 0.2, 0.05], color="#f4ece0")] + \
                 boxes(-6, 2.1, -7, 5) + boxes(1, 2.1, -7.2, 3) + boxes(9, 0, -3, 6)
MARKET_DRESS = [dict(shape="cyl", pos=[11, 1.0, -4], size=[0.9, 2.0, 1.1], color="#b5653a"), dict(shape="cyl", pos=[12.4, 0.8, -3], size=[0.7, 1.6, 0.85], color="#c27a48"),
                dict(shape="box", pos=[-8, 0.6, 4], size=[2.4, 1.2, 1.4], color="#8a6a48", rotY=20), dict(shape="cyl", pos=[-7.6, 1.6, 4], size=[0.5, 0.8], color="#d6a548")]
DRESS = {"pizzeria": PIZZERIA_DRESS, "market": MARKET_DRESS}
# ---------------------------------------------------------------- helpers (from the studio's long-story example)
def A(ch, x, z, yaw=0, face="neutralTalk", faces=(), clips=(), **kw):
    a = {"character": ch, "pos": [x, z], **({} if yaw is None else {"yaw": yaw}), "faces": [{"f": 0, "v": face}] + [{"word": w, "v": v} for w, v in faces]}
    if clips: a["clips"] = [({"clip": c, "word": w} if isinstance(w, int) and w >= 0 else {"clip": c, "at": -w - 1000}) for c, w in clips]
    a.update(kw); return a
TALKERS = {"neutralTalk", "bigHappy", "smug", "angryTalk", "dotSmile", "worried", "deadpan", "happyArcs", "angryFrown", "nervous", "laugh", "eyesClosedTalk"}
PAIR = {"neutralTalk": "eyesClosedTalk", "bigHappy": "laugh", "laugh": "bigHappy", "worried": "nervous", "nervous": "worried", "blank": "worried", "deadpan": "blank", "smug": "happyArcs",
        "dotSmile": "happyArcs", "happyArcs": "dotSmile", "angryFrown": "angryTalk", "angryTalk": "angryFrown", "hollowShock": "blank", "scream": "hollowShock", "grittedAngry": "angryTalk", "disgust": "deadpan"}
HELD = lambda clip: (clip, -990)          # pose already held when the shot starts

def cam(target, frm, push=0.2, whip=None, out=None, shake=None, fov=47, rise=0, roll=None, to=None):
    t = list(target); p0 = list(frm)
    near = math.dist(p0, t) < 9.5                      # a close-up: barely push, or the head leaves the frame
    p1 = list(to) if to else [p0[i] + (t[i] - p0[i]) * (min(push, 0.05) if near else push * 1.3) for i in range(3)]; p1[1] += rise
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
def med(x, z, side=3.0, dist=11.5, h=4.4, ty=3.9, **kw): return cam([x, ty, z], [x + side, h, z + dist], **kw)
def close(x, z, side=1.6, dist=8.0, h=4.8, ty=4.7, **kw): return cam([x, ty, z], [x + side, h, z + dist], **kw)
def wide(x, z, side=7, dist=30, h=8, ty=5, **kw): return cam([x, ty, z], [x + side, h, z + dist], **kw)
G = 1.35   # Grub's size
def gclose(x, z, side=1.8, **kw): return cam([x, 5.0 * G, z], [x + side, 5.0 * G, z + 8.0 * G], **kw)
def gmed(x, z, side=3.5, **kw): return cam([x, 3.9 * G, z], [x + side, 4.4 * G, z + 11.5 * G], **kw)
def track(target, frm, delta, shake=None, roll=None):
    t1 = [target[i] + delta[i] for i in range(3)]; p1 = [frm[i] + delta[i] for i in range(3)]
    c = {"fov": 47, "keys": [{"u": 0, "pos": list(frm), "target": list(target)}, {"u": 1, "pos": p1, "target": t1, "ease": "linear"}]}
    if shake: c["shake"] = shake
    if roll: c["roll"] = roll
    return c
IMPACT = lambda f=0: [{"f0": f, "f1": f + 10, "ampDeg": [0.5, 0.5], "mode": "alt", "decay": 0.75}]
RUMBLE = lambda f=0, n=50: [{"f0": f, "f1": f + n, "ampDeg": [0.04, 0.5], "mode": "alt", "bursts": 2}]
TREMBLE = lambda f=0, n=25: [{"f0": f, "f1": f + n, "ampDeg": [0.25, 0.35], "mode": "random"}]
def props(*items): return {"type": "props", "items": [dict(i) for i in items]}
def crowd(area, n, facing=0, cheer=0.0, seed=1, **kw): return {"palette": "tribe", "count": n, "area": list(area), "facing": facing, "cheer": cheer, "seed": seed, **kw}
def TRIBE(seed=1, mood="calm", cheer=0.0, z0=-28, z1=-12, spears=0.25, n=34, **kw):
    return [crowd([-22, z0, 18, z1], n, 0, cheer, seed, mood=mood, spears=spears, **kw), crowd([-30, z0 - 12, 26, z0 - 2], n // 2, 0, cheer, seed + 5, mood=mood, spears=spears)]
CUE = [0]
L = lambda w: fr(w) - fr(CUE[0])                       # a word's local frame in the current shot
def mammoth(x, z, yaw=0, state="awake", states=(), **kw):
    v = {"type": "mammoth", "pos": [x, 0, z], "yaw": yaw, "state": state, **kw}
    if states: v["states"] = [{"f": L(w) if w >= 0 else 0, "v": s} for w, s in states]
    return v
def goose(x, y, z, yaw=0, state="angry", **kw): return {"type": "goose", "pos": [x, y, z], "yaw": yaw, "state": state, **kw}
STONES = lambda x, z: [dict(shape="box", pos=[x + dx, 0.4 + dy, z + dz], size=[0.9, 0.8, 0.9], color=c, rotY=r) for dx, dy, dz, c, r in
                       [(0, 0, 0, "#8a8a90", 10), (1, 0, 0.3, "#9a948c", 40), (0.5, 0.8, 0.1, "#7a7a82", 25), (-1, 0, 0.4, "#a8a49c", 5)]]
FISH = lambda x, z: [dict(shape="box", pos=[x + dx, 1.5 + dy, z], size=[1.6, 0.5, 0.5], color="#9aa6ae", rotY=r) for dx, dy, r in [(0, 0, 20), (0.6, 0.3, -30)]] + \
                    [dict(shape="box", pos=[x + 0.9, 1.5, z + 0.3], size=[0.4, 0.6, 0.2], color="#7a868e", rotY=20)]
def sneaker(x, y, z, yaw=0, rx=0): return [dict(shape="box", pos=[x, y, z], size=[0.8, 0.55, 1.6], color="#f4f4f0", rotY=yaw, rotX=rx), dict(shape="box", pos=[x, y - 0.3, z], size=[0.82, 0.2, 1.66], color="#2a2a30", rotY=yaw, rotX=rx),
                                           dict(shape="box", pos=[x, y + 0.05, z], size=[0.84, 0.16, 0.9], color="#1f8f8a", rotY=yaw, rotX=rx)]
def bark(x, z, broken=False):
    if broken: return [dict(shape="box", pos=[x + dx, 0.12, z + dz], size=[0.9, 0.18, 0.4], color="#5a3a22", rotY=r) for dx, dz, r in [(-1.2, 0.8, 30), (1.4, 0.4, -50), (0.3, 1.6, 80), (-0.4, -0.9, 10)]]
    return [dict(shape="box", pos=[x + s * 0.5, 0.35, z], size=[1.05, 0.7, 1.15], color="#5a3a22") for s in (-1, 1)]
def leaves(x, z): return [dict(shape="box", pos=[x + s * 0.5, 0.4, z + 0.1], size=[1.2, 0.8, 1.3], color="#4f7a2a", rotY=s * 12) for s in (-1, 1)] + \
                         [dict(shape="box", pos=[x + s * 0.5, 0.85, z + 0.3], size=[1.0, 0.1, 1.0], color="#6a9a3a", rotY=s * 30) for s in (-1, 1)]

def S(id, cue, scene, actors, camera, vfx=(), crowds=(), sound=None, sfx=(), **over):
    dress = over.pop('dress', True)
    vfx = list(vfx) + ([props(*DRESS[scene])] if scene in DRESS and dress else [])
    for i, a in enumerate(actors):
        if a.get('talk') is False: del a['talk']
        elif 'talk' not in a and i == 0 and a['character'] == 'me' and a['faces'][0]['v'] in TALKERS: a['talk'] = True   # the narrator mouths the words
    s = {"id": f"{len(shots) + 1:02d}_{id}", "cue": cue, **json.loads(json.dumps(SCENES[scene])), "actors": actors, "camera": camera}
    if vfx: s["vfx"] = list(vfx)
    if crowds: s["crowds"] = list(crowds)
    if sound: s["sound"] = sound
    for k, v in over.items():
        if isinstance(v, dict) and isinstance(s.get(k), dict): s[k] = {**s[k], **v}
        else: s[k] = v
    out = list(sfx)
    if any(v["type"] == "flame" for v in vfx) or (s["setParams"].get("fire")): out.append({"type": "fire", "at": 0, "dur": "shot", "gain": -6})
    out = [x for x in out if os.path.exists(os.path.join(HERE, "..", "..", "sfx", x["type"] + ".wav"))]
    if out: s["sfx"] = out
    shots.append(s)
def at(cue): CUE[0] = cue; return cue
E = lambda t, w=None, **k: {"type": t, **({"word": w} if w is not None else {"at": 0}), **k}

def crowd(area, n, facing=0, cheer=0.0, seed=1, **kw): return {"palette": "roman", "count": n, "area": list(area), "facing": facing, "cheer": cheer, "seed": seed, **kw}
def ROMANS(seed=1, mood="calm", cheer=0.0, z0=-30, z1=-14, n=30, x0=-8, x1=12, **kw):
    return [crowd([x0, z0, x1, z1], n, 0, cheer, seed, mood=mood, **kw), crowd([x0 - 4, z0 - 14, x1 + 4, z0 - 2], n // 2, 0, cheer, seed + 5, mood=mood)]
def LINE(seed=3, mood="calm", z0=-4, z1=-46, x=2.5, n=34, cheer=0.0): return [crowd([x - 1.6, z1, x + 1.6, z0], n, 0, cheer, seed, mood=mood), crowd([x - 4, z1 - 10, x + 4, z1], n // 3, 0, cheer, seed + 1, mood=mood)]
def stall(x, z, yaw=0, awning="#1f8f8a", **kw): return {"type": "stall", "pos": [x, 0, z], "yaw": yaw, "awning": awning, **kw}
def tower(x, z, lean=0, missing=0, leans=None, **kw):
    v = {"type": "tower", "pos": [x, 0, z], "lean": lean, "missing": missing, **kw}
    if leans: v["leans"] = [{"f": L(w) if w >= 0 else 0, "v": d} for w, d in leans]
    return v
def oven(x, z, yaw=0, **kw): return {"type": "oven", "pos": [x, 0, z], "yaw": yaw, **kw}
def pizza(x, y, z, kind="pepperoni", **kw): return {"type": "pizza", "pos": [x, y, z], "kind": kind, **kw}
TOWER_BG = lambda lean=0: tower(-12, -70, lean)
MYSTALL = lambda: [stall(-3, -3, 0), oven(5, -6, -25)]
P = 0.3   # stronger push-ins (lesson: camera motion was far below the target)
FACE = [0, 4.75, -3.35]   # the emperor's face when he stands at (0, -4) facing +Z

# ================================================================ 1. the accident (0-28)
S("delivering", at(0), "pizzeria", [A("me", -2, -2, 25, "neutralTalk", faces=[(1, "nervous")], prop="pizzabox")],
  cam([-2, 3.9, -2], [6, 4.6, 8], push=P, out=10), sfx=[E("pop_soft_in"), E("whoosh_air", 2)])
S("back", at(3), "market", [], {"fov": 50, "keys": [{"u": 0, "pos": [24, 70, 90], "target": [0, 4, -30]}, {"u": 1, "pos": [10, 24, 40], "target": [-4, 6, -40], "ease": "easeOutQuad"}]},
  vfx=[TOWER_BG(), stall(-6, -18, 70, "#c2633a"), stall(8, -26, -70, "#7d8a4a")], crowds=ROMANS(1, n=40), sound="whoosh", sfx=[E("transition"), E("clock_tick", gain=-8)])
S("while", at(6), "pizzeria", [A("me", -2, -2, 20, "deadpan", faces=[(8, "smug")], prop="pizzabox")], close(-2, -2, side=1.4), sfx=[E("click", 9)])
S("landed", at(10), "market", [A("me", 0, 2, 10, "hollowShock", faces=[(14, "blank")], clips=[HELD("sitLanded")], prop="pizzabox")],
  wide(0, 0, side=5, dist=20, h=6, ty=3.5, push=P, shake=IMPACT(0)), vfx=[TOWER_BG(), stall(-7, -12, 70, "#c2633a"), stall(8, -16, -70, "#7d8a4a")],
  crowds=[crowd([-10, -14, 10, -4], 22, 0, 0, 2, mood="stunned")], sound="hit", sfx=[E("pop_b", 11), E("crowd_murmur", dur="shot", gain=-8)])
S("holding", at(16), "market", [A("me", 0, 2, 10, "blank", faces=[(18, "nervous")], clips=[HELD("sitLanded")], prop="pizzabox", look=[0.03, -0.02])],
  cam([0, 2.9, 2], [1.6, 3.4, 9.5], push=0.05), crowds=[crowd([-10, -14, 10, -4], 22, 0, 0, 2, mood="stunned")], sfx=[E("pop_soft", 18)])
S("guard", at(20), "market", [A("tullo", 2, -2, -20, "angryFrown", faces=[(23, "grittedAngry")], prop="sword")],
  cam([2, 5.4, -2], [3.6, 5.6, 7.4], push=0.05, whip=-8), vfx=[stall(-6, -14, 70, "#c2633a")], crowds=[crowd([-8, -22, 10, -10], 18, 0, 0, 3, mood="worried")], sound="whoosh", sfx=[E("whoosh_quick"), E("sword_draw", 24)])
S("pointed", at(24), "market", [A("tullo", 2, -3, -25, "grittedAngry", prop="sword", clips=[("reachForward", 24)]), A("me", -4.5, -1, 120, "nervous", prop="pizzabox", talk=False)],
  cam([0, 4.4, -1.5], [-3, 5.2, 10], push=P), crowds=[crowd([-8, -22, 10, -10], 18, 0, 0, 3, mood="worried")], sfx=[E("pop_c", 26)])

# ================================================================ 2. the first bite (29-57)
S("naturally", at(29), "market", [A("me", 0, 0, 10, "smug", prop="pizzabox")], close(0, 0, side=1.4), crowds=[crowd([-8, -22, 10, -10], 18, 0, 0, 3, mood="worried")], sfx=[E("pop_soft_in")])
S("opened", at(31), "market", [A("me", -1, 0, 30, "bigHappy", prop="pizza", clips=[HELD("presentPlate")]), A("tullo", 3.5, -2, -50, "blank", prop="sword", look=[-0.03, 0.03])],
  med(1, -1, side=-2, dist=13, push=P), crowds=[crowd([-8, -24, 10, -12], 20, 0, 0, 4, mood="stunned")], sfx=[E("pop_b", 32), E("bell_pop", 34)])
S("large", at(37), "market", [A("me", 0, 0, 15, "bigHappy", faces=[(39, "laugh")], prop="pizza", clips=[HELD("presentPlate")])], close(0, 0, side=-1.4),
  crowds=[crowd([-8, -24, 10, -12], 20, 0, 0, 4)], sfx=[E("money", 38, gain=-6)])
S("bite", at(41), "market", [A("tullo", 0, -1, 0, "blank", faces=[(44, "hollowShock")], prop="pizza", clips=[HELD("presentPlate")])],
  cam([0, 5.4, -1], [1.6, 5.6, 7.6], push=0.05), crowds=[crowd([-8, -24, 10, -12], 20, 0, 0, 4, mood="stunned")], sfx=[E("crunch", 43), E("pop_soft", 44)])
S("crying", at(45), "market", [A("tullo", 0, -1, 0, "laugh", faces=[(47, "worried")], prop="pizza", clips=[HELD("presentPlate")], blink=False)],
  cam([0, 5.4, -1], [-1.6, 5.2, 7.2], push=0.05, shake=TREMBLE(4, 30)), vfx=[{"type": "steam", "pos": [0, 6.4, -0.6], "count": 10, "spread": 0.8, "rise": 0.05, "size": 0.6, "color": "#bfe4ff", "opacity": 0.5}],
  crowds=[crowd([-8, -24, 10, -12], 20, 0, 0, 4, mood="stunned")], sfx=[E("sob", 46)])
S("noon", at(48), "market", [A("tullo", 2.5, -1, 0, "bigHappy", prop="pizza", clips=[HELD("presentPlate")])],
  {"fov": 50, "keys": [{"u": 0, "pos": [5, 6, 9], "target": [2.5, 5, -1]}, {"u": 0.5, "pos": [14, 14, 22], "target": [2, 3, -24], "ease": "easeOutQuad"}, {"u": 1, "pos": [15, 15, 24], "target": [2, 3, -26], "ease": "linear"}]},
  vfx=[TOWER_BG(), stall(-6, -16, 70, "#c2633a"), stall(9, -30, -70, "#7d8a4a")], crowds=LINE(5, mood="calm"), sound="whoosh", sfx=[E("whoosh_air"), E("crowd_murmur", dur="shot", gain=-6)])
S("line", at(53), "market", [], track([3, 4.6, -10], [9, 5, -2], [0, 0, -14]), vfx=[stall(-6, -16, 70, "#c2633a")], crowds=LINE(6, mood="calm"), sfx=[E("pop_c", 55)])

# ================================================================ 3. the shop (58-94)
S("only", at(58), "market", [A("me", 0, 0, 10, "worried", faces=[(61, "nervous")], prop="pizzabox")], close(0, 0, side=1.4),
  crowds=LINE(7, z0=-6, mood="calm"), sfx=[E("pop_soft", 61)])
S("promised", at(63), "market", [A("me", 0, 0, 10, "bigHappy", faces=[(66, "nervous")], clips=[("handUpQuick", 64)])], med(0, 0, side=-3, push=P),
  crowds=[crowd([-9, -16, 9, -4], 28, 0, 0.6, 8, mood="cheer")], sfx=[E("crowd_cheer", 64, dur="shot", gain=-6), E("pop_b", 66)])
S("shop", at(67), "market", [A("me", -3, -5, 0, "bigHappy", faces=[(69, "smug")])], cam([-2, 3.6, -4], [6, 5.2, 9], push=P, whip=8),
  vfx=MYSTALL() + [TOWER_BG()], crowds=LINE(9, x=4, z0=0), sound="whoosh", sfx=[E("whoosh_quick"), E("bell_pop", 69)])
S("problem", at(71), "market", [A("me", -3, -5, 0, "deadpan", faces=[(72, "hollowShock")])], close(-3, -5, side=-1.4), vfx=MYSTALL(), sound="hit", sfx=[E("hit_low", 72)])
S("tomatoes", at(73), "market", [A("me", -3, -5, 0, "worried", faces=[(76, "nervous")], clips=[("shrugOut", 74)])], med(-3, -4, side=3, push=P),
  vfx=MYSTALL() + [pizza(-1.5, 1.75, -3, "dough")], crowds=LINE(9, x=4, z0=0), sfx=[E("pop_soft", 74)])
S("another", at(77), "market", [A("me", -3, -5, 0, "deadpan")], wide(-3, -10, side=-6, dist=26, h=9, ty=7, push=P), vfx=MYSTALL() + [TOWER_BG()],
  crowds=LINE(9, x=4, z0=0), sfx=[E("clock_tick", dur="shot", gain=-4)])
S("grapes", at(81), "market", [A("me", -3, -5, 0, "smug", clips=[HELD("presentPlate")])], cam([-2.4, 3.5, -3.6], [-0.4, 4.7, 4.4], push=0.12),
  vfx=MYSTALL() + [pizza(-1.6, 1.75, -2.8, "purple")], sfx=[E("pop_b", 82)])
S("spat", at(84), "market", [A("tullo", 3, -1, -15, "disgust", prop="pizza")], med(2, -2, side=3, dist=14, push=P),
  crowds=[crowd([-6, -14, 10, -4], 22, 0, 0, 10, mood="worried")], vfx=[{"type": "steam", "pos": [3, 5.4, 0], "count": 12, "spread": 0.6, "rise": 0.04, "size": 0.5, "color": "#7a3a7e", "opacity": 0.8}],
  sfx=[E("spit", 85), E("pop_c", 85)])
S("fish", at(86), "market", [A("me", -3, -5, 0, "nervous", faces=[(89, "worried")])], cam([-2.4, 3.5, -3.6], [0.4, 4.7, 4.6], push=0.12),
  vfx=MYSTALL() + [pizza(-1.6, 1.75, -2.8, "fish"), {"type": "props", "items": [dict(shape="cyl", pos=[0.2, 2.2, -3], size=[0.35, 1.2, 0.45], color="#8a5a2a")]}], sfx=[E("pop_soft", 88)])
S("loved", at(90), "market", [A("tullo", 3, -1, -15, "bigHappy", faces=[(92, "laugh")], prop="pizza", clips=[HELD("cheerLoop")])], med(2, -2, side=-3, dist=14, push=P),
  crowds=[crowd([-6, -16, 10, -4], 26, 0, 0.7, 11, mood="cheer")], sound="whoosh", sfx=[E("crowd_cheer", dur="shot", gain=-4), E("bell_pop", 93)])

# ================================================================ 4. the tower and the oven (95-137)
S("oven", at(95), "market", [A("me", 0, 2, -20, "neutralTalk", faces=[(97, "smug")])], med(0, 1, side=3, push=P), vfx=[oven(-6, -4, 20, glow=0, fire=False), TOWER_BG()], sfx=[E("pop_soft_in")])
S("bricks", at(98), "market", [A("me", 2.5, -6, -40, "smug", faces=[(103, "nervous")], clips=[("reachForward", 99)])],
  cam([0, 3, -9], [7, 3.4, 3], push=P), vfx=[tower(-1, -11, 0, 5, radius=3.2)], sfx=[E("stone_scrape", 99), E("rocks_drop", 101, gain=-6), E("pop_b", 104)])
S("lean", at(107), "market", [A("me", 8, -4, -140, "hollowShock", look=[0, -0.05])],
  cam([0, 14, -12], [9, 2.5, 14], push=0.12, shake=RUMBLE(0, 40)), vfx=[tower(-1, -12, leans=[(-1, 0), (109, 0), (111, 7)], missing=5, radius=3.2)],
  crowds=[crowd([-12, -9, 12, -1], 18, 180, 0, 12, mood="panic")], sound="hit", sfx=[E("rumble", 108), E("stone_creak", 109), E("crowd_panic", 110, dur="shot", gain=-8)])
S("black", at(112), "market", [A("me", -4.5, 0, 120, "blank", faces=[(117, "deadpan")])], cam([-2, 3.4, -2], [3, 4.4, 8], push=0.15),
  vfx=[oven(-1, -4, 0), pizza(-1, 3.3, -0.9, "burnt", tilt=[25, 0]), {"type": "steam", "pos": [-1, 3.8, -1], "count": 14, "spread": 0.8, "rise": 0.06, "size": 0.9, "color": "#3a3634", "opacity": 0.7}],
  sfx=[E("sizzle", dur="shot", gain=-8), E("pop_c", 117)])
S("sandal", at(118), "market", [A("tullo", 0, 0, 0, "deadpan", faces=[(121, "angryFrown")], prop="pizza", clips=[HELD("presentPlate")])],
  cam([0.6, 2.6, 0.5], [2.4, 3.6, 8], push=0.12), vfx=[pizza(1.2, 0.2, 1.6, "flat")], sfx=[E("pop_soft", 121), E("slap", 123)])
S("spun", at(125), "market", [A("me", 0, 0, 0, "smug", clips=[("castUpBoth", 126)])], med(0, 0, side=3, dist=13, ty=4.6, push=P),
  vfx=[pizza(0, 7.6, 0.3, "dough", spin=30, size=1.3)], crowds=LINE(13, x=0, z0=-6, mood="calm"), sfx=[E("whoosh_short", 127), E("whoosh_air", 130)])
S("tv", at(133), "market", [A("me", 0, 0, 0, "bigHappy", faces=[(136, "laugh")], clips=[HELD("castUpBoth")])], cam([0, 5.4, 0], [1.6, 4.8, 8.2], push=0.05),
  vfx=[pizza(0, 7.6, 0.3, "dough", spin=30, size=1.3)], sfx=[E("pop_b", 136)])

# ================================================================ 5. the emperor (138-172)
S("flew", at(138), "market", [], cam([0, 10, -11], [5, 6, 6], to=[0, 10, -14]),
  vfx=[pizza(0, 8, 2, "dough", spin=30, size=2.0, tilt=[35, 0], arc={"f0": 0, "f1": L(143), "from": [0, 8, 2], "to": [0, 7, -24], "height": 4})], crowds=LINE(13, x=0, z0=-4, mood="worried"),
  sound="whoosh", sfx=[E("whoosh_air"), E("crowd_gasp", 140)])
S("face", at(143), "market", [A("emperor", 0, -4, 0, "blank", faces=[(145, "hollowShock")], blink=False), A("guard", -3.5, -6, 15, "blank"), A("guard", 3.5, -6, -15, "blank")],
  med(0, -4, side=2.5, dist=12.5, ty=4.6, push=0.15, shake=IMPACT(L(145))),
  vfx=[pizza(0, 8, 10, "dough", size=1.3, spin=30, tilt=[90, 0], arc={"f0": 0, "f1": L(145), "from": [0, 8, 10], "to": FACE, "height": 1})],
  sound="hit", sfx=[E("splat", 145), E("crowd_gasp", 146, gain=-4)])
S("drew", at(147), "market", [A("guard", -3, -2, 20, "grittedAngry", prop="sword", clips=[("reachForward", 148)]), A("guard", 3, -2, -20, "grittedAngry", prop="sword", clips=[("reachForward", 148)]),
                               A("tullo", 0, -5, 0, "angryFrown", prop="sword", clips=[("reachForward", 149)])],
  med(0, -3, side=-2, dist=13, push=P, shake=IMPACT(L(149))), sound="hit", sfx=[E("sword_draw", 148), E("sword_draw", 149, gain=-3)])
S("peeled", at(152), "market", [A("emperor", 0, -4, 0, "blank", faces=[(155, "deadpan")], clips=[("reachForward", 154)])], close(0, -4, side=1.4),
  vfx=[pizza(1.6, 3.2, -2.6, "dough", size=1.3, tilt=[70, 20])], sfx=[E("peel", 154), E("pop_soft", 156)])
S("chewed", at(157), "market", [A("emperor", 0, -4, 0, "deadpan", faces=[(158, "eyesClosedTalk")], talk=True)], close(0, -4, side=-1.4, dist=7.6), crowds=[crowd([-8, -22, 8, -10], 20, 0, 0, 14, mood="stunned")],
  sfx=[E("chew", 157), E("clock_tick", gain=-8)])
S("pointed2", at(159), "market", [A("emperor", 0, -4, 0, "angryFrown", clips=[("reachForward", 160)]), A("guard", -3.5, -6, 15, "angryFrown", prop="sword")],
  med(0, -4, side=3, dist=12, ty=4.4, push=P), sfx=[E("pop_c", 160)])
S("me", at(162), "market", [A("me", 0, 2, 180, "hollowShock", talk=False)], cam([0, 4.7, 2], [-1.4, 4.8, -6], push=0.05, whip=8, shake=TREMBLE(0, 20)), sound="whoosh", sfx=[E("whoosh_quick")])
S("thisman", at(163), "market", [A("emperor", 0, -4, 0, "angryTalk", faces=[(166, "neutralTalk")], talk=True, clips=[HELD("reachForward")])], close(0, -4, side=1.6),
  crowds=[crowd([-8, -22, 8, -10], 20, 0, 0, 14, mood="stunned")], sfx=[E("pop_soft_in")])
S("plate", at(167), "market", [A("emperor", 0, -4, 0, "bigHappy", faces=[(170, "laugh")], talk=True, clips=[("armsUp", 168)]), A("guard", -3.5, -6, 15, "bigHappy"), A("guard", 3.5, -6, -15, "bigHappy")],
  med(0, -4, side=-3, dist=13, push=P), crowds=[crowd([-9, -22, 9, -10], 24, 0, 0.7, 15, mood="cheer")], sound="hit", sfx=[E("crowd_cheer", 169, dur="shot", gain=-4), E("bell_pop", 172)])

# ================================================================ 6. five hundred pizzas (173-201)
S("ordered", at(173), "market", [A("emperor", 0, -4, 0, "smug", talk=True, clips=[("pointUp", 174)]), A("me", 3, 1, -150, "hollowShock", talk=False)],
  cam([1, 4.4, -2], [-6, 5, 9], push=P), sfx=[E("pop_b", 175), E("money", 176, gain=-6)])
S("colosseum", at(177), "colOut", [A("me", 0, 0, 0, "nervous", prop="pizzabox")],
  {"fov": 55, "keys": [{"u": 0, "pos": [0, 5, 10], "target": [0, 5, 0]}, {"u": 0.6, "pos": [6, 9, 30], "target": [0, 20, -40], "ease": "easeOutQuad"}, {"u": 1, "pos": [7, 10, 32], "target": [0, 21, -40], "ease": "linear"}]},
  sound="whoosh", sfx=[E("riser", 177, lead=0.6, gain=-6), E("clock_tick", gain=-6)])
S("guarded", at(182), "market", [A("tullo", 2, -1, -30, "angryFrown", faces=[(185, "smug")], prop="sword")], med(0, -2, side=3, dist=12, push=P),
  vfx=[oven(-3, -4, 20), {"type": "flame", "pos": [-3, 4.9, -4.6], "size": 0.8}], crowds=[crowd([-12, -22, 10, -10], 22, 0, 0, 17, mood="calm")], sfx=[E("fire", dur="shot", gain=-8)])
S("kneaded", at(187), "market", [A("me", 0, 1, 0, "bigHappy", prop="pizza", clips=[HELD("presentPlate")])], wide(0, -6, side=-5, dist=22, h=8, ty=4, push=P),
  vfx=[oven(6, -8, -20), {"type": "pizzaStack", "pos": [-3, 0, 0], "count": 10}, {"type": "pizzaStack", "pos": [-5, 0, -1], "count": 7}, {"type": "pizzaStack", "pos": [3.5, 0, -1], "count": 12},
       {"type": "props", "items": [dict(shape="box", pos=[x, 1.4, -6], size=[3.4, 0.2, 2], color="#8a6a48") for x in (-7, -2, 3)] + [dict(shape="cyl", pos=[x + dx, 1.62, -6], size=[0.8, 0.2], color="#f1e6cf") for x in (-7, -2, 3) for dx in (-0.8, 0.8)]}],
  crowds=[crowd([-10, -9, 8, -7.5], 10, 0, 0.8, 18, mood="cheer"), crowd([-12, -18, 10, -10], 20, 0, 0, 19, mood="calm")], sfx=[E("pop_c", 189), E("loading_soft", 191)])

S("night", at(193), "arena", [], {"fov": 55, "keys": [{"u": 0, "pos": [0, 30, 60], "target": [0, 6, 0]}, {"u": 1, "pos": [0, 18, 34], "target": [0, 6, -8], "ease": "easeOutQuad"}]},
  sound="whoosh", sfx=[E("transition"), E("crowd_cheer", dur="shot", gain=-8)])
S("gladiators", at(195), "arena", [A("gladiator", -2.5, 0, 60, "grittedAngry", prop="sword", clips=[("castForward", 195)]), A("gladiator", 2.5, 0, -60, "angryTalk", prop="sword", clips=[("castForward", 196)])],
  med(0, 0, side=2, dist=14, ty=4.8, push=P, shake=IMPACT(L(196))), sound="hit", sfx=[E("sword_clash", 196), E("crowd_cheer", dur="shot", gain=-6)])
S("eat", at(197), "arena", [A("gladiator", -2.5, 0, 40, "bigHappy", faces=[(200, "laugh")], prop="pizza", clips=[HELD("presentPlate")]), A("gladiator", 2.5, 0, -40, "laugh", faces=[(200, "bigHappy")], prop="pizza", clips=[HELD("presentPlate")])],
  med(0, 0, side=-2, dist=14, ty=4.8, push=P), vfx=[{"type": "pizzaStack", "pos": [0, 0, 1.5], "count": 9}], sfx=[E("crunch", 199), E("crowd_laugh", 200, gain=-4)])

# ================================================================ 7. the coda (202-242)
S("official", at(202), "arena", [A("emperor", 0, 0, 0, "smug", faces=[(205, "bigHappy")], talk=True, prop="pizza", clips=[("armsUp", 206)]), A("tullo", -4, -2, 20, "bigHappy", prop="sword")],
  med(0, 0, side=3, dist=13, ty=4.6, push=P), sfx=[E("pop_b", 204), E("crowd_cheer", 206, dur="shot", gain=-4)])
S("food", at(206), "arena", [A("emperor", 0, 4.5, 0, "bigHappy", faces=[(208, "laugh")], clips=[("armsUp", 206)])], cam([0, 5, 0], [4, 5.5, 16], push=0.3),
  vfx=[{"type": "pizzaStack", "pos": [x, 0, z], "count": c} for x, z, c in [(0, 0, 16), (-2.6, -0.4, 12), (2.6, -0.3, 13), (-1.3, 2.2, 9), (1.4, 2.3, 10), (-4.6, 1, 7), (4.5, 1.2, 8), (-3.8, -3, 14), (3.8, -3, 15)]], sound="hit", sfx=[E("crowd_cheer", dur="shot", gain=-2), E("bell_pop", 208)])
S("sent", at(211), "market", [A("me", 7, -2, 220, "smug", faces=[(214, "nervous")])], cam([-1, 12, -12], [8, 3.5, 12], push=0.15),
  vfx=[tower(-1, -12, 7, 5, radius=3.2, leans=[(-1, 7), (215, 7), (216, 9)]), {"type": "props", "items": [dict(shape="box", pos=[-1, 0.5, -6.5], size=[8, 0.5, 2.5], color="#7a5636"), dict(shape="cyl", pos=[-4.5, 0.7, -5.4], size=[0.9, 0.4], color="#5a3a22", rotX=90), dict(shape="cyl", pos=[2.5, 0.7, -5.4], size=[0.9, 0.4], color="#5a3a22", rotX=90)]}],
  sfx=[E("cart", 213, gain=-9), E("whoosh_air", 215)])

import random as _rnd
def TOWN(cx, cz, n, seed, spread=22, keep=None):
    """a little Italian town: plastered houses of different sizes with tiled roofs, cypress trees, a town wall"""
    R = _rnd.Random(seed); items = []
    walls = ["#e6d2aa", "#efe0c0", "#e2b890", "#d9a878", "#f0e6d0", "#e8c89a"]; roofs = ["#b5532e", "#a8482a", "#c0603a", "#9a4226"]
    for k in range(n):
        x = cx + R.uniform(-spread, spread); z = cz + R.uniform(-spread * 0.9, spread * 0.3)
        if keep and abs(x - keep[0]) < keep[2] and abs(z - keep[1]) < keep[2]: continue
        w = R.uniform(4, 7); d = R.uniform(4, 6); h = R.choice([4, 5, 6, 7, 9])
        items.append(dict(shape="box", pos=[x, h / 2, z], size=[w, h, d], color=R.choice(walls)))
        items.append(dict(shape="box", pos=[x, h + 0.5, z], size=[w + 0.5, 1.0, d + 0.5], color=R.choice(roofs)))
        for wx in (-w * 0.25, w * 0.25):  # two dark windows on the side facing the camera
            items.append(dict(shape="box", pos=[x + wx, h * 0.6, z - d / 2 - 0.05], size=[0.8, 1.1, 0.1], color="#4a3424"))
    for k in range(n // 2):  # cypress trees
        x = cx + R.uniform(-spread * 1.3, spread * 1.3); z = cz + R.uniform(-spread, spread * 0.3)
        if keep and abs(x - keep[0]) < keep[2] and abs(z - keep[1]) < keep[2]: continue
        hh = R.uniform(6, 10)
        items.append(dict(shape="cyl", pos=[x, hh / 2, z], size=[0.25, hh, 1.1], color="#2f4a26"))
    items.append(dict(shape="box", pos=[cx, 1.5, cz - spread * 0.55], size=[spread * 2.2, 3, 1.2], color="#cdb58e"))  # town wall
    return {"type": "props", "items": items}
S("pisa", at(216), "country", [], wide(0, 60, side=8, dist=50, h=10, ty=10, push=P),
  vfx=[tower(0, 60, 5), TOWN(0, 64, 30, 7, keep=(3, 68, 11))],
  sound="whoosh", sfx=[E("transition"), E("bell_pop", 221)])
S("recipe", at(222), "market", [A("me", 0, 0, 10, "smug", faces=[(225, "happyArcs")], clips=[HELD("presentPlate")])], close(0, 0, side=1.4),
  vfx=[{"type": "props", "items": [dict(shape="box", pos=[1.1, 3.0, 1.3], size=[1.4, 1.8, 0.08], color="#efe2c0", rotY=-10), dict(shape="cyl", pos=[1.1, 3.95, 1.3], size=[0.12, 1.6], color="#c9a46a", rotZ=90), dict(shape="cyl", pos=[1.1, 2.05, 1.3], size=[0.12, 1.6], color="#c9a46a", rotZ=90)]}],
  sfx=[E("paper", 223), E("pop_soft", 226)])
S("naples", at(227), "country", [], {"fov": 50, "keys": [{"u": 0, "pos": [0, 30, -10], "target": [0, 2, 60]}, {"u": 1, "pos": [0, 22, 20], "target": [0, 2, 110], "ease": "linear"}]},
  vfx=[TOWN(0, 125, 40, 11, spread=28), {"type": "props", "items": [dict(shape="box", pos=[0, 0.05, 200], size=[600, 0.1, 90], color="#3f7fa8"), dict(shape="cyl", pos=[-40, 22, 210], size=[3, 44, 60], color="#6e5e52"), dict(shape="cyl", pos=[-40, 45, 210], size=[2.4, 2, 3], color="#3a3430")]}],
  sfx=[E("whoosh_air", 228), E("pop_c", 231)])
S("which", at(232), "pizzeria", [A("me", -2, -2, 20, "deadpan", faces=[(234, "blank")], prop="pizzabox")], close(-2, -2, side=-1.4), sound="whoosh", sfx=[E("transition"), E("clock_tick", gain=-6)])
S("later", at(235), "pizzeria", [A("me", -2, -2, 25, "blank", prop="pizzabox")], wide(-2, -4, side=6, dist=18, h=6, ty=4, push=P), sfx=[E("clock_tick", dur="shot", gain=-4)])
S("delivering2", at(238), "pizzeria", [A("me", -2, -2, 20, "nervous", faces=[(241, "hollowShock")], prop="pizzabox")], close(-2, -2, side=1.4, shake=TREMBLE(L(240), 25)), sfx=[E("pop_b", 239), E("camera_shutter", 242)])

# every face must stay alive: an actor left on one expression gets a second one half-way through the shot
for i, s in enumerate(shots):
    nxt = shots[i + 1]["cue"] if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/rome-pizza.wav", "names": ["Tullo", "Rome", "Italy", "Emperor", "Colosseum", "Pisa", "Naples", "TV"], "sfx": [], "endHoldFrames": 32, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
