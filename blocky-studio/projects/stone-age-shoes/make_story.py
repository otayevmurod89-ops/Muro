"""Writes story.json for 'I SOLD SHOES TO THE CAVEMAN...'. Shots are listed in order with the word index they start on.
usage: python projects/stone-age-shoes/make_story.py   (run from the studio folder)"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(HERE, "words.json"), encoding="utf-8"))["words"]
fr = lambda i: round(W[i]["t"] * 30)
shots = []

# ---------------------------------------------------------------- looks
BLUE_SKY = {"top": "#4f86d8", "horizon": "#b4d2f4", "gradientHeight": 0.5, "haze": "#e2edf9", "hazeHeight": 0.06, "cloudLight": "#ffffff", "cloudDark": "#aebcd8", "cloudCover": 0.36, "cloudScale": 1.3, "cloudSeed": 5}
DAY = {"sky": BLUE_SKY, "fog": {"color": "#cfdcf2", "density": 0.0035},
       "lights": {"hemi": {"sky": "#dfe6ff", "ground": "#9a948c", "intensity": 0.95}, "key": {"color": "#fff0d8", "intensity": 3.2, "from": [0.55, 0.62, 0.6], "shadow": True}}}
CAVE_L = {"sky": BLUE_SKY, "fog": {"color": "#d8e0ee", "density": 0.003},
          "lights": {"hemi": {"sky": "#f0e2cc", "ground": "#8a7868", "intensity": 2.0}, "key": {"color": "#ffecd4", "intensity": 2.8, "from": [0.45, 0.7, 0.75], "shadow": True}}}
DAWN = {"sky": {"top": "#7f6fa6", "horizon": "#f2b49a", "gradientHeight": 0.55, "haze": "#f0c0a8", "hazeHeight": 0.06, "cloudLight": "#fbd8c4", "cloudDark": "#9a7494", "cloudCover": 0.45, "cloudScale": 1.2, "cloudSeed": 4},
        "fog": {"color": "#e8c4b8", "density": 0.003},
        "lights": {"hemi": {"sky": "#d8aab8", "ground": "#5a3a34", "intensity": 1.1}, "key": {"color": "#ffd0a8", "intensity": 2.6, "from": [0.45, 0.5, 0.8], "shadow": True}}}
MORN = {"sky": {**BLUE_SKY, "horizon": "#f4c8a8", "haze": "#f6dcc8", "cloudLight": "#fff2e4", "cloudDark": "#c8aab8"}, "fog": {"color": "#f0d8c8", "density": 0.003},
        "lights": {"hemi": {"sky": "#f0dcd0", "ground": "#9a8478", "intensity": 1.05}, "key": {"color": "#ffd8b0", "intensity": 3.2, "from": [0.5, 0.5, 0.7], "shadow": True}}}
NIGHT_POST = {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.36, "radius": 0.8, "threshold": 0.92}, "ao": {"radius": 1.5, "intensity": 1}, "grade": {"saturation": 1.05, "contrast": 1.0, "lift": [0, 0, 0], "gain": [1.05, 0.97, 0.9], "gamma": 1, "vignette": 0}}
NIGHT_L = {"post": NIGHT_POST, "lights": {"hemi": {"sky": "#9a6a60", "ground": "#3a2018", "intensity": 1.5}, "key": {"color": "#ffd8b8", "intensity": 2.6, "from": [0.35, 0.6, 0.8], "shadow": True}}}
SHOP_L = {"lights": {"hemi": {"sky": "#eef0f6", "ground": "#8a8a90", "intensity": 2.0}, "key": {"color": "#fff6ea", "intensity": 1.9, "from": [0.5, 0.8, 0.7], "shadow": True}}}

# ---------------------------------------------------------------- places
SHOP = {"chairs": [], "table": None, "wall": "#eceaf0", "wallDark": "#d6d4dc", "mortar": "#c8c6ce", "tile": "#1f8f8a", "tileDark": "#17706c", "tileBand": [7.6, 8.4],
        "stoneBand": None, "floor": "#d8d8dc", "floorDark": "#b8b8be", "ceiling": "#f2f2f4"}
CAMP = {"fire": [6, -9]}
VALLEY = {"view": "outside", "hill": None, "trees": [[-30, -18], [-24, 8], [22, -24], [-42, 0], [44, -26], [-20, 60], [26, 72], [-44, 88], [8, 110]],
          "boulders": [[-16, -10, 2.2], [14, 6, 1.6], [8, -18, 2.8], [-26, -26, 3.4], [28, 12, 2], [-12, 40, 2.6], [18, 52, 3.2]]}
MUD = {**VALLEY, "mud": [[0, -4, 7], [-9, -10, 4.5], [9, -12, 5]]}
THORNS = {**VALLEY, "thorns": [[-14, -4, 9, 2.5], [-2, -5, 9, 2.5], [10, -4, 9, 2.5], [-8, 2, 7, 2], [6, 2, 7, 2]]}
HILL = {**VALLEY, "hill": {"x": -30, "z": -12, "width": 24, "length": 50, "height": 18}}
SCENES = {
    "shop":   dict(set="kitchen", setParams=SHOP, look="INTERIOR_NEUTRAL", lookOverrides=SHOP_L, shadow={"focus": [-3, 3, -4], "extent": 26}),
    "cave":   dict(set="cave", setParams=CAMP, look="DAY_SUN", lookOverrides=CAVE_L, shadow={"focus": [0, 0, -4], "extent": 40}),
    "caveN":  dict(set="cave", setParams={"fire": [3, -4]}, look="NIGHT_EMBER", lookOverrides=NIGHT_L, shadow={"focus": [0, 0, -4], "extent": 40}),
    "valley": dict(set="cave", setParams=VALLEY, look="DAY_SUN", lookOverrides=DAY, shadow={"focus": [0, 0, -10], "extent": 60}),
    "mud":    dict(set="cave", setParams=MUD, look="DAY_SUN", lookOverrides=DAY, shadow={"focus": [0, 0, -6], "extent": 50}),
    "dawn":   dict(set="cave", setParams=VALLEY, look="DAY_SUN", lookOverrides=MORN, shadow={"focus": [0, 0, -6], "extent": 60}),
    "thorns": dict(set="cave", setParams=THORNS, look="DAY_SUN", lookOverrides=MORN, shadow={"focus": [0, 0, -4], "extent": 50}),
    "plain":  dict(set="cave", setParams=VALLEY, look="DAY_SUN", lookOverrides=MORN, shadow={"focus": [0, 0, 10], "extent": 70}),
}

# ---------------------------------------------------------------- set dressing (plain blocks)
def shelf(x, z, w=8, rows=3, seed=0):
    it = [dict(shape="box", pos=[x, 4.2, z], size=[w, 8.4, 1.6], color="#c8b89a")]
    cols = ["#e8742a", "#2a6ad0", "#e8c23a", "#d03a3a", "#3aa86a", "#f2f2f2", "#7a4ab0", "#1c1c20"]
    for r in range(rows):
        y = 1.4 + r * 2.5
        it.append(dict(shape="box", pos=[x, y - 0.75, z + 0.3], size=[w, 0.2, 1.4], color="#a8987a"))
        for k in range(int(w // 1.6)):
            it.append(dict(shape="box", pos=[x - w / 2 + 0.9 + k * 1.6, y, z + 0.4], size=[1.4, 1.0, 1.0], color=cols[(k * 3 + r * 5 + seed) % len(cols)]))
    return it
SHOP_DRESS = shelf(-8, -10.2, 9, seed=1) + shelf(2.5, -10.2, 9, seed=4) + shelf(10.5, -10.2, 6, seed=2) + \
    [dict(shape="box", pos=[-3, 0.9, 1.5], size=[6, 1.8, 2.2], color="#2a3a4a"), dict(shape="box", pos=[-3, 1.85, 1.5], size=[6.2, 0.15, 2.4], color="#1f8f8a"),
     dict(shape="box", pos=[6, 0.35, -2], size=[2.4, 0.7, 1.6], color="#c8c8d0", rotY=20), dict(shape="box", pos=[6, 0.72, -2], size=[0.9, 0.04, 1.5], color="#2a2a30", rotY=20),
     dict(shape="box", pos=[-12.5, 6.5, -6], size=[0.2, 6, 4], color="#9ab8d0"), dict(shape="box", pos=[3, 9.6, -10.6], size=[8, 1.4, 0.2], color="#1f8f8a"), dict(shape="box", pos=[3, 9.6, -10.45], size=[7, 0.5, 0.1], color="#f4f4f0")]
CAVE_DRESS = [dict(shape="box", pos=[-9, 0.15, -6], size=[5, 0.3, 3.4], color="#a8884e", rotY=15), dict(shape="box", pos=[-9.3, 0.32, -6.2], size=[4, 0.08, 2.6], color="#c8a86a", rotY=15),
              dict(shape="cyl", pos=[-12, 0.6, 3], size=[0.9, 1.2, 1.1], color="#8a6a48"), dict(shape="cyl", pos=[11, 0.5, -3], size=[0.7, 1.0, 0.9], color="#9a7a54"),
              dict(shape="box", pos=[9, 0.3, 4], size=[2.6, 0.35, 0.5], color="#ece4cc", rotY=40), dict(shape="box", pos=[9.4, 0.3, 4.6], size=[1.8, 0.3, 0.4], color="#ece4cc", rotY=-30),
              dict(shape="cyl", pos=[-6, 4.5, -14], size=[0.12, 9], color="#7a5636", rotZ=12), dict(shape="cyl", pos=[-5.2, 4.5, -14.2], size=[0.12, 9], color="#7a5636", rotZ=8)]
def tent(x, z, h=7, r=4, col="#b89a6a"): return [dict(shape="cyl", pos=[x, h / 2, z], size=[0.1, h, r], color=col), dict(shape="cyl", pos=[x, h + 0.5, z], size=[0.12, 1.4], color="#5a3a22")]
def fishrack(x, z): return [dict(shape="cyl", pos=[x - 2, 2, z], size=[0.15, 4], color="#6a4a2e"), dict(shape="cyl", pos=[x + 2, 2, z], size=[0.15, 4], color="#6a4a2e"),
                            dict(shape="cyl", pos=[x, 3.8, z], size=[0.12, 4.4], color="#6a4a2e", rotZ=90)] + \
                           [dict(shape="box", pos=[x - 1.5 + k, 3.0, z], size=[0.35, 1.3, 0.12], color="#9aa6ae") for k in range(4)]
VALLEY_DRESS = tent(14, -22) + tent(22, -16, 6, 3.4, "#a88a5a") + tent(-22, -18, 6.5, 3.6, "#c4a676") + fishrack(-3, -26) + \
    [dict(shape="cyl", pos=[2, 0.25, -20], size=[1.6, 0.5], color="#4a4038"), dict(shape="box", pos=[2, 0.7, -20], size=[1.8, 0.4, 0.4], color="#5a3a22", rotY=30), dict(shape="box", pos=[2, 0.7, -20], size=[1.8, 0.4, 0.4], color="#5a3a22", rotY=-40)]
DRESS = {"shop": SHOP_DRESS, "cave": CAVE_DRESS, "caveN": CAVE_DRESS, "valley": VALLEY_DRESS, "mud": VALLEY_DRESS, "dawn": VALLEY_DRESS, "thorns": VALLEY_DRESS, "plain": VALLEY_DRESS}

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

# ================================================================ 1. the accident (0-29)
S("shop", at(0), "shop", [A("me", -2, -4, 30, "neutralTalk", faces=[(1, "nervous")], prop="shoebox", clips=[HELD("hug")])],
  cam([-2, 3.9, -4], [6, 4.6, 6], push=0.22, out=10), sfx=[E("whoosh_air", at=L(2) + 0), E("pop_soft_in")])
S("back", at(3), "valley", [], {"fov": 50, "keys": [{"u": 0, "pos": [30, 60, 120], "target": [0, 4, -20]}, {"u": 1, "pos": [12, 26, 60], "target": [-8, 6, -30], "ease": "easeOutQuad"}]},
  crowds=TRIBE(1), sound="whoosh", sfx=[E("transition")])
S("working", at(6), "shop", [A("me", -2, -4, 25, "deadpan", faces=[(10, "smug")], prop="shoebox", clips=[HELD("hug")])], close(-2, -4, side=1.4), sfx=[E("click", 10)])
S("landed", at(12), "cave", [A("me", -1, 2, 15, "hollowShock", faces=[(16, "blank")], clips=[HELD("sitLanded")], prop="shoebox")],
  cam([-0.5, 3.6, 0], [3.5, 4.6, 12], push=0.15, shake=IMPACT(L(13))), sound="hit", sfx=[E("pop_b", 13), E("transition")])
S("hugging", at(17), "cave", [A("me", -1, 2, 15, "nervous", faces=[(19, "worried")], clips=[HELD("sitLanded"), HELD("hug")], prop="shoebox")],
  cam([-1, 3.4, 2], [0.8, 3.6, 9.5], push=0.05))
S("huge", at(22), "cave", [A("grub", 2, -3, -20, "angryFrown", faces=[(26, "grittedAngry")], prop="club"), A("me", -3.5, 4, 160, "nervous", clips=[HELD("sitLanded")], prop="shoebox")],
  cam([1.5, 6.0, -3], [-2.5, 3.2, 11], push=0.18), sfx=[E("riser", 26, lead=1.84, gain=-3)])
S("club", at(27), "cave", [A("grub", 2, -3, -20, "grittedAngry", clips=[("pointUp", 27)], prop="club")], gclose(2, -3, shake=IMPACT(L(29))), sound="hit", sfx=[E("whoosh_quick", 28)])

# ================================================================ 2. the sale (30-91)
S("naturally", at(30), "cave", [A("me", -1, 2, 15, "deadpan", faces=[(31, "smug")], prop="shoebox", clips=[HELD("hug")])], close(-1, 2, side=1.2), sfx=[E("pop_soft", 31)])
S("trained", at(32), "cave", [A("me", -1.5, 2, 30, "smug", faces=[(37, "bigHappy")], prop="shoebox", clips=[HELD("hug")]), A("grub", 4, -2, -30, "angryFrown", prop="club")],
  cam([1, 4.6, 0], [-6, 4.4, 10], push=0.2))
S("tryon", at(40), "cave", [A("me", -2, 2.5, 40, "bigHappy", clips=[("presentPlate", 40)], prop="shoe"), A("grub", 3, -1, -40, "blank", faces=[(45, "worried")], prop="club")],
  cam([2.4, 5.6, -1], [-5.5, 5.2, 7], push=0.15), sfx=[E("bell_pop", 44)])
S("sniffed", at(47), "cave", [A("grub", 1, -2, 0, "blank", faces=[(48, "disgust")], clips=[("presentPlate", -1000)], prop="shoe", look=[0, 0.04])], gclose(1, -2, side=0.8), sfx=[E("pop_c", 48)])
S("licked", at(51), "cave", [A("grub", 1, -2, 10, "disgust", faces=[(52, "bigHappy")], clips=[("presentPlate", -1000)], prop="shoe")], gclose(1, -2, side=-1.4), sfx=[E("pop_soft_in", 51)])
S("hat", at(53), "cave", [A("grub", 2, -2, -15, "bigHappy", faces=[(55, "laugh")], clips=[("armsUp", 55)]), A("me", -3.5, 3.5, 30, "deadpan")],
  cam([0.5, 5.6, -1], [-2.5, 5.6, 16], push=0.2), vfx=[props(*sneaker(2, 8.0, -2, -15))], sfx=[E("pop_b", 55), E("bell_pop", 58)])
S("foot", at(60), "cave", [A("me", -1.5, 1.5, 50, "neutralTalk", clips=[("reachForward", 61)]), A("grub", 2.5, -1, -40, "happyArcs", faces=[(64, "blank")])],
  cam([0.8, 3.6, 0], [1.5, 4.2, 14], push=0.15), vfx=[props(*sneaker(1.9, 0.35, -0.2, -40))], sfx=[E("whoosh_quick", 61)])
S("attack", at(66), "cave", [A("grub", 2, -2, -10, "blank", faces=[(68, "grittedAngry")])], gclose(2, -2, shake=IMPACT(L(70))), sound="hit", sfx=[E("pop_c", 68)])
S("kicked", at(72), "cave", [A("grub", 2, -2, -60, "grittedAngry", clips=[("kick", 73)]), A("me", -3, 1.5, 120, "scream", faces=[(74, "hollowShock")], clips=[("armsUp", 73)])],
  cam([-0.5, 3.5, 0], [1, 4.5, 15], push=0.2), sfx=[E("whoosh_air", 73), E("whoosh_short", 74)])
S("rock", at(76), "cave", [A("grub", 1.5, -2, -80, "grittedAngry", clips=[("kick", 76)])], cam([-1, 1.4, -1.5], [-3, 2.2, 6], push=0.05, shake=IMPACT(L(79))),
  vfx=[props(dict(shape="box", pos=[-1.6, 0.8, -1.5], size=[1.6, 1.6, 1.4], color="#7a7068", rotY=30), dict(shape="box", pos=[-1.4, 1.8, -1.4], size=[0.6, 1.0, 0.6], color="#8a8078", rotY=40, rotZ=15))],
  sound="hit", sfx=[E("pop_b", 79), E("rocks_drop", 79, gain=-2)])
S("hurt", at(81), "cave", [A("grub", 2, -2, -10, "hollowShock", faces=[(83, "blank")], look=[0, 0.05])], gclose(2, -2, side=-1.2), sfx=[E("pop_soft", 83)])
S("magic", at(84), "cave", [A("grub", 2, -2, 0, "blank", faces=[(86, "bigHappy"), (90, "laugh")], clips=[("armsUp", 88)])], gmed(2, -2, side=2.5),
  vfx=[{"type": "embers", "count": 40, "box": [3, 3, 3], "centre": [2.6, 0.8, -1.2], "size": 0.16, "gain": 2.4, "rise": 0.8}], sfx=[E("bell_pop", 88), E("riser", 91, lead=1.84, gain=-4)])

# ================================================================ 3. the tribe (92-119)
S("tribe", at(92), "valley", [A("chief", 0, -6, 0, "bigHappy", clips=[HELD("cheerLoop")])], wide(0, -14, side=6, dist=34, h=9, whip=-9, push=0.22),
  crowds=TRIBE(2, mood="cheer", cheer=0.6), sound="whoosh", sfx=[E("crowd_cheer", dur="shot", gain=-2), E("transition")])
S("wanted", at(96), "valley", [A("chief", -1, -4, 5, "bigHappy", faces=[(97, "angryTalk")], clips=[("pointUp", 97)]), A("hunterA", 3.5, -5, -10, "bigHappy", clips=[HELD("cheerLoop")])],
  med(1, -4.5, side=2, dist=13), crowds=TRIBE(3, mood="cheer", cheer=0.7, z0=-24, z1=-9), sfx=[E("crowd_cheer", dur="shot", gain=-6), E("pop_c", 97)])
S("onepair", at(99), "valley", [A("me", 0, 2, 0, "nervous", faces=[(102, "worried")], prop="shoebox", clips=[HELD("hug")])], close(0, 2, side=1.4), crowds=TRIBE(3, mood="cheer", cheer=0.4, z0=-22, z1=-8))
S("promised", at(104), "valley", [A("me", 0, 2, 10, "smug", faces=[(107, "bigHappy")], clips=[("shrugOut", 106)])], med(0, 2, side=2.5),
  crowds=TRIBE(4, mood="cheer", cheer=0.8, z0=-20, z1=-6), sfx=[E("crowd_cheer", 108, dur="shot", gain=-3), E("click", 107)])
S("stones", at(110), "valley", [A("me", 0, 2, 15, "blank", faces=[(114, "happyArcs")]), A("hunterB", 4.5, 0.5, -60, "happyArcs", clips=[("reachForward", 112)])],
  cam([1.5, 2.6, 2.5], [-3.5, 4.2, 12], push=0.18), vfx=[props(*STONES(1.6, 4.2))], sfx=[E("money", 114), E("rocks_drop", 114, gain=-6)])
S("fish", at(115), "valley", [A("me", 0, 2, 15, "disgust", faces=[(116, "deadpan")]), A("hunterA", 4.5, 0.5, -60, "bigHappy", clips=[("reachForward", 115)])],
  cam([1.5, 2.6, 2.5], [-3.5, 4.2, 12], push=0.15), vfx=[props(*STONES(1.6, 4.2), *FISH(1.2, 4.6))], sfx=[E("pop_b", 115)])
S("goose", at(116), "valley", [A("me", -1.5, 0, 20, "hollowShock", faces=[(119, "scream")], clips=[("armsUp", 119)])],
  cam([0.6, 1.8, 2.8], [1.4, 2.2, 9.5], push=0.05, shake=IMPACT(L(119))), vfx=[goose(1.2, 0, 3.0, 200, "stand", states=[{"f": L(118), "v": "angry"}, {"f": L(119), "v": "flap"}])],
  sound="hit", sfx=[E("pop_c", 118), E("whoosh_quick", 119), E("goose_honk", 118), E("goose_honk", 119, gain=-3)])

# ================================================================ 4. the fixes (120-146)
S("bark", at(120), "valley", [A("me", -2, 1, 60, "neutralTalk", clips=[("reachForward", 121)]), A("hunterABark", 1.5, 0, -50, "happyArcs", faces=[(125, "bigHappy")])],
  cam([0, 2.4, 0.5], [-1, 3.6, 10], push=0.15), vfx=[props(*bark(1.5, 0))], sfx=[E("loading_soft", 121, gain=-4)])
S("snapped", at(127), "valley", [A("hunterA", 0.5, 0, 10, "hollowShock", faces=[(129, "scream")], clips=[("armsUp", 129)])], cam([0.5, 3.2, 0], [1.8, 3.6, 10.5], push=0.08, shake=IMPACT(L(129))),
  vfx=[props(*bark(0.5, 0, True))], sound="hit", sfx=[E("wood_snap", 129, gain=2), E("pop_b", 129)])
S("cried", at(130), "valley", [A("grub", 1, -2, 0, "worried", faces=[(131, "scream")])], gclose(1, -2), vfx=[{"type": "steam", "pos": [1.4, 5.9, -0.9], "count": 6, "spread": 0.5, "rise": -3, "size": 0.35, "color": "#8ac8f0", "opacity": 0.8}],
  sfx=[E("drip", 131), E("drip", at=L(131) + 8)])
S("mudworse", at(132), "mud", [A("hunterB", -2, -4, 15, "worried", faces=[(134, "nervous")]), A("hunterA", 2, -3.5, -15, "nervous")],
  wide(0, -6, side=4, dist=22, h=7, push=0.18), crowds=[crowd([-12, -14, 12, -8], 14, 0, 0, 7, mood="worried")], sfx=[E("splash", 133, gain=-6), E("mud_squelch", 134)])
S("stuck", at(135), "mud", [A("hunterA", -1.8, -4, 10, "scream", clips=[HELD("runLeaning")]), A("hunterB", 2.2, -4, -10, "nervous", faces=[(137, "hollowShock")], clips=[HELD("armsUp")])],
  med(0, -4, side=1.5, dist=12, ty=3.2), vfx=[{"type": "steam", "pos": [0, 0.3, -4], "count": 8, "spread": 4, "rise": 0.6, "size": 1.2, "color": "#4a3624", "opacity": 0.5}],
  sfx=[E("mud_squelch", 135), E("mud_squelch", 137, gain=-3), E("drip", 137)])
S("leaves", at(138), "caveN", [A("me", -2.5, 0.5, 60, "neutralTalk", faces=[(144, "smug")], clips=[("reachForward", 140)]), A("hunterBLeaves", 1.5, -0.5, -40, "blank", faces=[(145, "happyArcs")])],
  cam([0, 2.8, 0], [-3.5, 4, 11], push=0.2), vfx=[props(*leaves(1.5, -0.5))], sound="whoosh", sfx=[E("transition"), E("drip", 145), E("pop_soft_in", 146)])

# ================================================================ 5. the mammoth (147-173)
S("morning", at(147), "dawn", [], {"fov": 50, "keys": [{"u": 0, "pos": [34, 14, 34], "target": [12, 4, -6]}, {"u": 1, "pos": [30, 12, 28], "target": [12, 4, -6], "ease": "easeOutQuad"}]},
  vfx=[mammoth(16, -6, -90, "sleep")], sound="whoosh", sfx=[E("transition"), E("clock_tick", gain=-8), E("snore", 148, gain=-2)])
S("sliding", at(149), "dawn", [A("chiefLeaves", -14, 2, 35, "scream", clips=[HELD("armsUp")], path=[{"u": 0, "pos": [-14, 2]}, {"u": 1, "pos": [2, -2]}])],
  track([-13, 3.4, 2], [-9, 5.0, 17], [15, 0, -4], roll=-6), sfx=[E("whoosh_air", 152), E("whoosh_quick", 153)])
S("into", at(154), "dawn", [A("chiefLeaves", 6, -5, 90, "hollowShock", faces=[(157, "scream")], clips=[HELD("armsUp")], path=[{"u": 0, "pos": [2, -4]}, {"word": 157, "pos": [7.5, -5.5]}, {"u": 1, "pos": [7.5, -5.5]}])],
  wide(10, -6, side=-4, dist=26, h=6, ty=5), vfx=[mammoth(16, -6, -90, "sleep")], sfx=[E("pop_b", 157), E("snore", 154, gain=-4)])
S("woke", at(158), "dawn", [], cam([14, 8, -6], [-6, 6, 14], push=0.12, shake=IMPACT(L(160))), vfx=[mammoth(16, -6, -60, "sleep", states=[(160, "awake")])],
  sound="hit", sfx=[E("riser_fear", 160, lead=7.15, gain=-3), E("elephant_trumpet", 160, gain=2)])
S("thorns", at(162), "thorns", [], wide(0, -4, side=8, dist=28, h=8, push=0.2, shake=RUMBLE(0, 40)),
  crowds=[crowd([-22, -8, 22, 3], 26, 90, 0, 9, mood="panic", walk=1.0, walkDir=90, run=True, speed=0.5), crowd([-26, -14, 26, -9], 12, 90, 0, 10, mood="panic", walk=1.0, walkDir=90, run=True)],
  sfx=[E("crowd_panic", dur="shot", gain=2), E("whoosh_air")])
S("except", at(166), "thorns", [A("grubShod", -8, -1, None, "happyArcs", clips=[HELD("walk")], path=[{"u": 0, "pos": [-8, -1]}, {"u": 1, "pos": [-2, -1]}])],
  track([-8, 3.9 * G, -1], [-5, 4.4 * G, 15], [6, 0, 0]), crowds=[crowd([-26, -16, 26, -10], 12, 90, 0, 11, mood="panic", walk=1.0, walkDir=90, run=True)], sfx=[E("crowd_panic", dur="shot", gain=-6), E("pop_soft", 167)])
S("strolled", at(168), "thorns", [A("grubShod", -2, -1, None, "dotSmile", clips=[HELD("walk")], path=[{"u": 0, "pos": [-2, -1]}, {"u": 1, "pos": [4, -1]}])],
  track([-2, 1.8, -1], [0.5, 2.2, 11], [6, 0, 0]), sfx=[E("pop_c", 173), E("crowd_panic", dur="shot", gain=-8)])

# ================================================================ 6. shoe man (174-200)
S("saw", at(174), "plain", [A("chiefLeaves", 0, 0, 20, "blank", faces=[(176, "hollowShock")], look=[-0.04, 0])], close(0, 0, side=-1.5), sfx=[E("pop_soft_in", 176)])
S("pointed", at(178), "plain", [A("chiefLeaves", 3, -2, -50, "angryTalk", clips=[("handUpQuick", 179)]), A("me", -4.5, 3, 130, "blank", faces=[(181, "nervous")])],
  cam([2.5, 4.4, -2], [-8, 6.2, 8], push=0.15), sfx=[E("click", 179)])
S("shoeman", at(182), "plain", [A("chiefLeaves", 0, 0, 15, "angryTalk", faces=[(183, "bigHappy")], talk=[182, 183])], close(0, 0, side=1.6, push=0.05), sfx=[E("pop_b", 183)])
S("handed", at(186), "plain", [A("me", -2.6, 1.5, 50, "blank", faces=[(190, "bigHappy")], prop="stoneSpear", clips=[("reachForward", 188)]), A("chiefLeaves", 2.8, -0.5, -50, "happyArcs", clips=[("reachForward", 187)])],
  med(0, 0.5, side=0.5, dist=14, h=4.8), crowds=TRIBE(12, mood="calm", z0=-20, z1=-8, spears=0.4), sfx=[E("bell_pop", 190)])
S("thought", at(191), "plain", [A("chiefLeaves", 1, -1, -10, "smug", faces=[(195, "happyArcs")], clips=[("pointUp", 198)])], med(1, -1, side=-2.5),
  crowds=TRIBE(13, mood="calm", z0=-18, z1=-6, spears=0.6), sfx=[E("pop_soft", 195)])
S("test", at(198), "plain", [A("me", 0, 1, 10, "nervous", faces=[(200, "worried")], prop="stoneSpear")], close(0, 1, side=-1.2),
  crowds=TRIBE(13, mood="calm", z0=-16, z1=-5, spears=0.6), sfx=[E("riser_burst", 201, lead=2.31, gain=-2)])

# ================================================================ 7. the charge (201-243)
S("charging", at(201), "plain", [], cam([0, 7, 40], [5, 2.6, 6], push=0.1, shake=RUMBLE(0, 60)),
  vfx=[mammoth(0, 64, 180, "charge", path=[{"f": 0, "pos": [0, 64]}, {"f": L(206), "pos": [0, 44]}])], sound="hit", sfx=[E("whoosh_air"), E("elephant_trumpet", 203, gain=2), E("stomp_heavy"), E("stomp_heavy", 204), E("stomp_heavy", 205)])
S("hid", at(206), "plain", [A("me", 0, 0, 0, "hollowShock", faces=[(208, "nervous")], prop="stoneSpear")], wide(0, -4, side=3, dist=17, h=5.6, ty=4, push=0.15, shake=RUMBLE(0, 40)),
  crowds=[crowd([-5, -9, 5, -2], 40, 0, 0, 14, mood="panic"), crowd([-9, -16, 9, -9], 12, 0, 0, 15, mood="panic")], sfx=[E("crowd_panic", dur="shot", gain=-2), E("stomp_heavy", 207, gain=-3), E("stomp_heavy", 209, gain=-3)])
S("panicked", at(211), "plain", [A("me", 0, 0, 0, "scream", faces=[(213, "hollowShock")], prop="stoneSpear")], close(0, 0, side=1.4, shake=TREMBLE(L(213), 20)), sfx=[E("pop_c", 213)])
S("closed", at(214), "plain", [A("me", 0, 0, 0, "deadpan", faces=[(216, "eyesClosedTalk")], clips=[HELD("hug")], blink=False)], close(0, 0, side=-1.4),
  vfx=[goose(1.9, 1.6, 0.9, 40, "held")], sfx=[E("click", 216), E("goose_honk", 215, gain=-4)])
S("threw", at(217), "plain", [A("me", 0, 0, 0, "deadpan", faces=[(218, "scream")], clips=[HELD("hug"), ("castForward", 218)])], cam([0, 4.5, 6], [6, 5, -9], push=0.1),
  vfx=[goose(1.1, 2.4, 1.2, 0, "held", states=[{"f": L(218) + 7, "v": "fly"}], arc={"f0": L(218) + 7, "f1": L(225), "from": [0.8, 4.6, 1.8], "to": [0, 9, 26], "height": 5})],
  sfx=[E("whoosh_air", at=L(218) + 6), E("goose_honk", 221)])
S("angrygoose", at(225), "plain", [], cam([0, 9, 30], [6, 6, 10], push=0.2),
  vfx=[goose(0, 9, 22, 0, "fly", arc={"f0": 0, "f1": L(230), "from": [0, 9, 20], "to": [0, 13.5, 33.5], "height": 3}), mammoth(0, 40, 180, "charge", path=[{"f": 0, "pos": [0, 44]}, {"f": L(230), "pos": [0, 40]}])],
  sound="whoosh", sfx=[E("whoosh_short", 229), E("goose_honk", 227), E("goose_honk", 230, gain=2)])
S("accident", at(231), "plain", [], cam([0, 9, 40], [9, 6, 18], push=0.15, shake=IMPACT(0)),
  vfx=[mammoth(0, 40, 180, "awake", path=[{"f": 0, "pos": [0, 40]}, {"f": L(236), "pos": [0, 56]}]),
       goose(0, 13.7, 33.6, 180, "angry", path=[{"f": 0, "pos": [0, 33.6]}, {"f": L(236), "pos": [0, 49.6]}])], sound="hit", sfx=[E("goose_honk", 231, gain=2), E("elephant_trumpet", 233), E("crowd_cheer", 235, dur="shot", gain=-4)])
S("became", at(237), "plain", [A("me", 0, 0, 0, "blank", faces=[(240, "smug")], prop="stoneSpear"), A("grubShod", -4.5, -3, 15, "bigHappy", clips=[HELD("cheerLoop")])],
  med(-1, -0.5, side=1.5, dist=14, shake=TREMBLE(L(242), 25)), crowds=TRIBE(16, mood="cheer", cheer=0.8, z0=-18, z1=-6, spears=0.3), sfx=[E("crowd_cheer", dur="shot", gain=-2), E("camera_shutter", 243)])

# every face must stay alive: an actor left on one expression gets a second one half-way through the shot
for i, s in enumerate(shots):
    nxt = shots[i + 1]["cue"] if i + 1 < len(shots) else len(W) - 1
    if fr(nxt) - fr(s["cue"]) < 34 or nxt - s["cue"] < 2: continue
    for a in s["actors"]:
        if len(a["faces"]) == 1 and a["faces"][0]["v"] in PAIR:
            a["faces"].append({"word": s["cue"] + (nxt - s["cue"] + 1) // 2, "v": PAIR[a["faces"][0]["v"]]})

story = {"audio": "audio/stone-age-shoes.wav", "names": ["Grub"], "sfx": [], "endHoldFrames": 32, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w", encoding="utf-8"), indent=1)
print(f"{len(shots)} shots -> story.json; mean shot {W[-1]['end'] / len(shots):.2f} s")
