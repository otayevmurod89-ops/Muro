"""Renders dumped frames with Blender Cycles.  python scripts/cycles.py <dumpdir> <outdir> <f1,f2|a-b> [w h spp threads]"""
import sys, json, base64, io, os, math, time, tempfile
import numpy as np, bpy
from mathutils import Matrix, Vector
D, O, SPEC = sys.argv[1:4]; W, H, SPP, TH = (list(map(int, sys.argv[4:8])) + [1080, 1920, 24, 4][len(sys.argv[4:8]):]); os.makedirs(O, exist_ok=True)
SUBMAX = int(os.environ.get("SUBMAX", 120000)) # polygons that may be smoothed once more in one shot: a crowd of dense models does not fit in memory
SKYL, SKYV, SUNE = float(os.environ.get("SKYL", 0.4)), float(os.environ.get("SKYV", 1.1)), float(os.environ.get("SUNE", 5.2))
fl = lambda s, n: np.frombuffer(base64.b64decode(s), np.float32).reshape(-1, n)
frames = list(range(*(lambda a, b: (a, b + 1))(*map(int, SPEC.split("-"))))) if "-" in SPEC else [int(x) for x in SPEC.split(",")]
info = json.load(open(D + "/info.json")); shot = lambda f: next(i for i, s in enumerate(info) if s["start"] <= f < s["end"])
UP = Matrix.Rotation(math.pi / 2, 4, "X"); M4 = lambda a: Matrix(np.array(a, float).reshape(4, 4).T.tolist()); up3 = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
tmp = tempfile.mkdtemp()
EARTH = {"dune": (0.86, 0.82, 0.57), "limestone": (0.78, 0.75, 0.5), "ashlar": (0.9, 0.87, 0.72)} # sand and stone are yellow-grey, never pink
def natural(c):
    """paint and cloth of the real world: nothing reflects more than about 85 %, and the purer a colour, the darker it is (a pale pure red turns pink)"""
    import colorsys; h, q, v = colorsys.rgb_to_hsv(*[max(0, x) for x in c]); return list(colorsys.hsv_to_rgb(h, min(0.965, q), v / math.sqrt(1 + v * v) * (1 - 0.42 * q ** 3)))
class Shot:
    def __init__(s, d):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.sc = bpy.context.scene; s.d = d; s.img = {}; s.geo = {}; s.mesh = {}; s.mat = {}; s.obj = {}; s.lights = []; s.puffs = {}; s.still = {}; s.count = {}; s.smooth = 0; s.flakes = None; s.sundir = None; s.setup(d)
    def setup(s, d):
        c = s.sc; c.render.engine = "CYCLES"; y = c.cycles; y.device = "CPU"; y.samples = SPP; y.use_adaptive_sampling = True; y.adaptive_threshold = 0.04; y.use_denoising = True; y.denoiser = "OPENIMAGEDENOISE"; y.denoising_input_passes = "RGB_ALBEDO_NORMAL"; y.denoising_prefilter = os.environ.get("DENO", "ACCURATE"); y.max_bounces = 5; y.diffuse_bounces = 2; y.glossy_bounces = 2; y.transmission_bounces = 3; y.transparent_max_bounces = 128; y.volume_bounces = 0; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 4; y.sample_clamp_direct = 12; y.blur_glossy = 1; y.use_light_tree = False
        c.render.use_persistent_data = True; c.render.threads_mode = "FIXED"; c.render.threads = TH; c.render.resolution_x, c.render.resolution_y = W, H; c.render.resolution_percentage = 100; c.render.image_settings.file_format = "PNG"; c.render.image_settings.compression = 15; c.render.film_transparent = False; c.render.filter_size = 1.2
        tl = os.environ.get("TEXLIM", "0")
        if tl != "0": c.render.use_simplify = True; y.texture_limit_render = tl
        c.view_settings.view_transform = "AgX"; c.view_settings.look = os.environ.get("LOOK", "AgX - Medium High Contrast"); c.view_settings.exposure = float(os.environ.get("EXPO", 1.0)) + float((d["look"] or {}).get("ev") or 0)
        cam = bpy.data.cameras.new("cam"); s.cam = bpy.data.objects.new("cam", cam); c.collection.objects.link(s.cam); c.camera = s.cam; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 24
        w = bpy.data.worlds.new("w"); c.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes["Background"]
        if (d["look"] or {}).get("sky") and d["sky"]: s.realsky(nt, bg, d)
        elif d["sky"]:
            k = d["sky"]; px = np.frombuffer(base64.b64decode(k["px"]), np.float32).reshape(-1, 3); a = np.ones((len(px), 4), np.float32); a[:, :3] = px; im = bpy.data.images.new("sky", k["w"], k["h"], float_buffer=True); im.pixels.foreach_set(a.ravel()); im.update(); e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = im; nt.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.0
        else: v = d["bg"] or [0.5, 0.5, 0.5]; bg.inputs[0].default_value = (*v[:3], 1); bg.inputs[1].default_value = 0.8
    def realsky(s, nt, bg, d):
        """a photographed sky (Poly Haven, CC0): the 8K picture for the eye, the HDR for the light, its sun taken out and given back by one hard lamp"""
        N, L = nt.nodes, nt.links; nm = d["look"]["sky"]; P = os.path.abspath("public/cinema/sky/") + "/"; im = bpy.data.images.load(P + nm + "_1k.exr"); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4); lum = a[..., :3].mean(2); iy, ix = np.unravel_index(lum[h // 2:].argmax(), lum[h // 2:].shape); phi = (0.5 - (ix + 0.5) / w) * 2 * math.pi
        up = lum[h // 2:]; cap = np.percentile(up, 99) * 1.5; a[..., :3] *= np.minimum(1, cap / np.maximum(lum, 1e-6))[..., None]; cs = np.sin((np.arange(h // 2) + 0.5) / h * math.pi)[:, None] * np.cos((np.arange(h // 2) + 0.5) / h * math.pi)[:, None]; mean = float((np.minimum(up, cap) * cs).sum() / (cs.sum() * w)); a[..., :3] *= (d["look"].get("fill") or SKYL) / mean; im2 = bpy.data.images.new("skylight", w, h, float_buffer=True); im2.pixels.foreach_set(a.ravel()); im2.update()
        v = d["look"].get("sun"); l = next(l for l in d["lights"] if l["type"] == "DirectionalLight" and l["cast"]); t = l["to"] or [0, 0, 0]; q = v or [l["pos"][i] - t[i] for i in range(3)]; az = math.atan2(-q[2], q[0]); s.sundir = Vector((q[0], -q[2], q[1])).normalized()
        tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, phi - az); L.new(tc.outputs["Generated"], mp.inputs[0]); e1 = N.new("ShaderNodeTexEnvironment"); e1.image = im2; e2 = N.new("ShaderNodeTexEnvironment"); e2.image = bpy.data.images.load(P + nm + "_8k.png"); e2.interpolation = "Cubic"; [L.new(mp.outputs[0], e.inputs[0]) for e in (e1, e2)]
        hs = N.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = 0.95 if "kloof" in nm else 1.35; hs.inputs["Value"].default_value = 1.0; L.new(e2.outputs[0], hs.inputs["Color"]); b2 = N.new("ShaderNodeBackground"); L.new(hs.outputs[0], b2.inputs[0]); b2.inputs[1].default_value = SKYV; L.new(e1.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1; lp = N.new("ShaderNodeLightPath"); mx = N.new("ShaderNodeMixShader"); L.new(lp.outputs[0], mx.inputs[0]); L.new(bg.outputs[0], mx.inputs[1]); L.new(b2.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["World Output"].inputs[0])
        if v: # the sun is in the picture: a blinding disc with its glare
            g = N.new("ShaderNodeTexCoord"); dt = N.new("ShaderNodeVectorMath"); dt.operation = "DOT_PRODUCT"; L.new(g.outputs["Generated"], dt.inputs[0]); dt.inputs[1].default_value = s.sundir; tot = None
            for pw, am in ((26000, 60), (1500, 2.2), (120, 0.55), (14, 0.16)):
                x = N.new("ShaderNodeMath"); x.operation = "POWER"; mxx = N.new("ShaderNodeMath"); mxx.operation = "MAXIMUM"; mxx.inputs[1].default_value = 0; L.new(dt.outputs["Value"], mxx.inputs[0]); L.new(mxx.outputs[0], x.inputs[0]); x.inputs[1].default_value = pw; y = N.new("ShaderNodeMath"); y.operation = "MULTIPLY_ADD"; y.inputs[1].default_value = am; L.new(x.outputs[0], y.inputs[0]); y.inputs[2].default_value = 0
                if tot: L.new(tot, y.inputs[2])
                tot = y.outputs[0]
            b3 = N.new("ShaderNodeBackground"); b3.inputs[0].default_value = (1, 0.95, 0.85, 1); z = N.new("ShaderNodeMath"); z.operation = "MULTIPLY"; L.new(tot, z.inputs[0]); L.new(lp.outputs[0], z.inputs[1]); L.new(z.outputs[0], b3.inputs[1]); ad = N.new("ShaderNodeAddShader"); L.new(mx.outputs[0], ad.inputs[0]); L.new(b3.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], N["World Output"].inputs[0])
    def vesuvius(s, bl):
        """the real mountain: elevation from the open terrain tiles, colours from Sentinel-2, a forest on its slopes. 2.2 times as steep as life, seen from the west."""
        P = os.path.abspath("public/cinema/terrain/") + "/"; z = np.load(P + "vesuvius.npz"); e = z["e"].astype(np.float64); e = sum(np.roll(e, (a, b), (0, 1)) * w for a, b, w in ((0, 0, .4), (1, 0, .15), (-1, 0, .15), (0, 1, .15), (0, -1, .15))); n = e.shape[0]; iy, ix = z["summit"]; tx, ty, tz = bl["top"][0], -bl["top"][2], bl["top"][1]; sv = (tz + 0.4) / (e.max() - 250); sh = sv / float(os.environ.get("VE", 2.2)); A = math.radians(float(os.environ.get("VAZ", 270))); st = float(z["step"]); jj, ii = np.meshgrid(np.arange(n), np.arange(n)); E = (jj - ix) * st * sh; No = (iy - ii) * st * sh; X = tx + E * math.cos(A) - No * math.sin(A); Y = ty + E * math.sin(A) + No * math.cos(A)
        rng = np.random.default_rng(3); r = np.hypot(X, Y); k = np.clip((r - 62) / 45, 0, 1); k = k * k * (3 - 2 * k); Z = (tz - (e.max() - e) * sv + 0.4) * k - 0.4; keep = (np.hypot(E, No) < 5400 * sh) & (Y > 20 if ty > 100 else True); idx = np.arange(n * n).reshape(n, n); q = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1)[keep[:-1, :-1] & (Z[:-1, :-1] > -0.45)]
        m = bpy.data.meshes.new("vesuvius"); m.vertices.add(n * n); m.vertices.foreach_set("co", np.stack([X, Y, Z], -1).astype(np.float32).ravel()); m.loops.add(q.size); m.loops.foreach_set("vertex_index", q.ravel().astype(np.int32)); m.polygons.add(len(q)); m.polygons.foreach_set("loop_start", np.arange(0, q.size, 4, dtype=np.int32)); m.uv_layers.new(name="uv").data.foreach_set("uv", np.stack([(jj + 0.5) / n, 1 - (ii + 0.5) / n], -1).reshape(-1, 2)[q.ravel()].astype(np.float32).ravel()); m.update(calc_edges=True); m.polygons.foreach_set("use_smooth", np.ones(len(q), bool))
        M = bpy.data.materials.new("lava"); M.use_nodes = True; nt = M.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.95; b.inputs["Specular IOR Level"].default_value = 0.15; im = N.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(P + "vesuvius.jpg"); im.interpolation = "Cubic"; g = N.new("ShaderNodeNewGeometry")
        def noise(sc, dt, ro): x = N.new("ShaderNodeTexNoise"); x.inputs["Scale"].default_value = sc; x.inputs["Detail"].default_value = dt; x.inputs["Roughness"].default_value = ro; L.new(g.outputs["Position"], x.inputs["Vector"]); return x.outputs[0]
        r1 = N.new("ShaderNodeMapRange"); L.new(noise(1.1, 12, 0.72), r1.inputs[0]); r1.inputs[1].default_value = 0.3; r1.inputs[2].default_value = 0.7; r1.inputs[3].default_value = 0.62; r1.inputs[4].default_value = 1.38; cc = N.new("ShaderNodeCombineColor"); [L.new(r1.outputs[0], cc.inputs[i]) for i in range(3)]; mu = N.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "MULTIPLY"; mu.inputs[0].default_value = 1; L.new(im.outputs[0], mu.inputs[6]); L.new(cc.outputs[0], mu.inputs[7]); L.new(mu.outputs[2], b.inputs["Base Color"]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.7; bp.inputs["Distance"].default_value = 0.5; L.new(noise(0.55, 9, 0.6), bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); s.fog(nt, b.outputs[0], N["Material Output"]); m.materials.append(M); o = bpy.data.objects.new("vesuvius", m); s.sc.collection.objects.link(o)
        from PIL import Image
        C = np.asarray(Image.open(P + "vesuvius.jpg").resize((n, n))).astype(float) / 255; gy, gx = np.gradient(e, st); slope = np.hypot(gx, gy); wood = (C[..., 1] > C[..., 0] * (0.93 + 0.2 * rng.random(e.shape))) & (e > 270) & (e < 900) & (slope < 0.9) & (r > 80) & (r < 330) & keep & (Z > 0.2); c = np.argwhere(wood); 
        if len(c):
            T = 60000; c = c[rng.integers(0, len(c), T)]; a, bb = c[:, 0], c[:, 1]; near = np.stack([X[a, bb], Y[a, bb], Z[a, bb]], -1); near[:, :2] += rng.uniform(-0.5, 0.5, (T, 2)) * st * sh; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); io = bpy.context.object; bv = np.array([v.co for v in io.data.vertices]); bf = np.array([p.vertices for p in io.data.polygons]); bpy.data.objects.remove(io); sz = rng.uniform(0.16, 0.42, (T, 1, 1)) * np.clip(near[:, 1] / 130, 0.7, 1.6)[:, None, None]; V_ = near[:, None] + (bv[None] * rng.uniform(0.72, 1.18, (T, len(bv), 1))) * sz * np.array([1, 1, 1.15]) + np.array([0, 0, 0.5]) * sz; F_ = (np.arange(T)[:, None, None] * len(bv) + bf[None]).reshape(-1, 3)
            tm = bpy.data.meshes.new("wood"); tm.vertices.add(T * len(bv)); tm.vertices.foreach_set("co", V_.astype(np.float32).ravel()); tm.loops.add(F_.size); tm.loops.foreach_set("vertex_index", F_.ravel().astype(np.int32)); tm.polygons.add(len(F_)); tm.polygons.foreach_set("loop_start", np.arange(0, F_.size, 3, dtype=np.int32)); col = (np.array([0.040, 0.066, 0.018])[None] * rng.uniform(0.55, 1.5, (T, 1)) + rng.uniform(0, 0.02, (T, 1)) * np.array([1, 0.6, 0])); tm.attributes.new("col", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate([np.repeat(col, len(bv), 0), np.ones((T * len(bv), 1))], 1).astype(np.float32).ravel()); tm.update(calc_edges=True); tm.polygons.foreach_set("use_smooth", np.ones(len(F_), bool)); W_ = bpy.data.materials.new("wood"); W_.use_nodes = True; wn = W_.node_tree; vc = wn.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "col"; pb = wn.nodes["Principled BSDF"]; wn.links.new(vc.outputs[0], pb.inputs["Base Color"]); pb.inputs["Roughness"].default_value = 0.9; pb.inputs["Specular IOR Level"].default_value = 0.1; s.fog(wn, pb.outputs[0], wn.nodes["Material Output"]); tm.materials.append(W_); s.sc.collection.objects.link(bpy.data.objects.new("wood", tm))
    def image(s, id, data):
        if id in s.img and not data: return s.img[id]
        h, b = data.split(",", 1); p = f"{tmp}/{len(os.listdir(tmp))}.{'png' if 'png' in h else 'jpg'}"; open(p, "wb").write(base64.b64decode(b))
        if id in s.img: s.img[id].filepath = p; s.img[id].reload(); return s.img[id]
        s.img[id] = bpy.data.images.load(p); return s.img[id]
    def material(s, m, skinned):
        k = m["id"] + ("s" if skinned else "")
        if (m["bl"] or {}).get("kind") == "beam": return s.beam(k, m["bl"])
        if k in s.mat: return s.mat[k]
        M = bpy.data.materials.new(m["name"] or "m"); M.use_nodes = True; nt = M.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]; outn = N["Material Output"]; s.mat[k] = M
        def tex(t, data):
            n = N.new("ShaderNodeTexImage"); n.image = s.img[t["id"]]; n.interpolation = "Cubic" if not data else "Linear"; n.extension = "CLIP" if t["wrap"] == "clip" else "REPEAT"
            if data and n.image.colorspace_settings.name != "Non-Color": n.image = n.image.copy(); n.image.colorspace_settings.name = "Non-Color"
            u = N.new("ShaderNodeUVMap"); u.uv_map = "uv1" if t["uv"] == 1 else "uv"; mp = N.new("ShaderNodeMapping"); rx, ry = t["rep"]; ox, oy = t["off"]
            if t["flip"]: mp.inputs[1].default_value = (ox, oy, 0); mp.inputs[3].default_value = (rx, ry, 1)
            else: mp.inputs[1].default_value = (ox, 1 - oy, 0); mp.inputs[3].default_value = (rx, -ry, 1)
            L.new(u.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0]); return n
        def mul(a, col):
            n = N.new("ShaderNodeMix"); n.data_type = "RGBA"; n.blend_type = "MULTIPLY"; n.inputs[0].default_value = 1; L.new(a, n.inputs[6])
            if isinstance(col, (list, tuple)): n.inputs[7].default_value = (*col[:3], 1)
            else: L.new(col, n.inputs[7])
            return n.outputs[2]
        c = m["color"]; cur = None; t = m["map"]; mapn = None; bl = m["bl"] or {}
        if bl.get("kind") == "mountain": cur = s.mountain(N, L, bl["h"], b)
        else:
            if t: mapn = tex(t, False); cur = mapn.outputs[0]; cur = mul(cur, c) if min(c) < 0.999 or max(c) > 1.001 else cur
            if m["vc"]: v = N.new("ShaderNodeVertexColor"); v.layer_name = "col"; cur = mul(cur, v.outputs[0]) if cur else mul(v.outputs[0], c)
        if bl.get("kind") == "snow":
            g = N.new("ShaderNodeNewGeometry"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Normal"], sp.inputs[0]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = bl["lo"]; r.inputs[2].default_value = bl["lo"] + 0.3; L.new(sp.outputs[2], r.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(r.outputs[0], x.inputs[0]); x.inputs[7].default_value = (0.86, 0.9, 0.96, 1)
            if cur: L.new(cur, x.inputs[6])
            else: x.inputs[6].default_value = (*c, 1)
            cur = x.outputs[2]
        if bl.get("kind") == "soot" and cur:
            n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 5.5; n.inputs["Detail"].default_value = 4; tc = N.new("ShaderNodeUVMap"); tc.uv_map = "uv"; L.new(tc.outputs[0], n.inputs["Vector"]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = 0.54; mr.inputs[2].default_value = 0.66; mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0.22; L.new(n.outputs[0], mr.inputs[0]); cc = N.new("ShaderNodeCombineColor"); [L.new(mr.outputs[0], cc.inputs[i]) for i in range(3)]; cur = mul(cur, cc.outputs[0])
        if "needle" in (m["name"] or "").lower() and cur: cur = mul(cur, (1.7, 3.4, 1.6))
        if (m["name"] or "") == "oldstone" and cur: # a coarse scan seen from afar: lichen patches, pits and grain on top of its own colours
            ge = N.new("ShaderNodeNewGeometry"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 2.6; n.inputs["Detail"].default_value = 14; n.inputs["Roughness"].default_value = 0.72; L.new(ge.outputs["Position"], n.inputs["Vector"]); rp = N.new("ShaderNodeMapRange"); rp.inputs[1].default_value = 0.34; rp.inputs[2].default_value = 0.66; rp.inputs[3].default_value = 0.42; rp.inputs[4].default_value = 1.12; L.new(n.outputs[0], rp.inputs[0]); cc = N.new("ShaderNodeCombineColor"); [L.new(rp.outputs[0], cc.inputs[i]) for i in range(3)]; hs = N.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = 0.5; L.new(mul(cur, cc.outputs[0]), hs.inputs["Color"]); cur = hs.outputs[0]; bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.9; bp.inputs["Distance"].default_value = 0.12; L.new(n.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
        if m["type"] != "MeshBasicMaterial" and not m["sheen"] > 0:
            earth = EARTH.get((m["name"] or "").lower())
            if cur: cur = s.natural(N, L, mul(cur, earth) if earth else cur)
            else: c = natural(c)
            if m["name"] == "ocean": c = [c[0] * 0.35, c[1] * 0.5, c[2] * 0.55] # deep water: most of what one sees is the reflected sky
        if cur: L.new(cur, b.inputs["Base Color"])
        else: b.inputs["Base Color"].default_value = (*c, 1)
        if (m["name"] or "").lower() == "soil": # crumbly earth: fine bumps and darker, damper patches
            tc = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 5; n.inputs["Detail"].default_value = 12; n.inputs["Roughness"].default_value = 0.75; L.new(tc.outputs["Object"], n.inputs["Vector"]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 1; bp.inputs["Distance"].default_value = 0.012; L.new(n.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); rp = N.new("ShaderNodeMapRange"); rp.inputs[1].default_value = 0.3; rp.inputs[2].default_value = 0.7; rp.inputs[3].default_value = 0.45; rp.inputs[4].default_value = 1.5; L.new(n.outputs[0], rp.inputs[0]); cc = N.new("ShaderNodeCombineColor"); [L.new(rp.outputs[0], cc.inputs[i]) for i in range(3)]; rgb = N.new("ShaderNodeRGB"); rgb.outputs[0].default_value = (*c, 1); L.new(mul(rgb.outputs[0], cc.outputs[0]), b.inputs["Base Color"]); b.inputs["Specular IOR Level"].default_value = 0.15
        b.inputs["Roughness"].default_value = max(0.12, m["rough"]); b.inputs["Metallic"].default_value = m["metal"]
        for key, inp, ch in (("roughMap", "Roughness", 1), ("metalMap", "Metallic", 2)):
            if m[key]: n = tex(m[key], True); q = N.new("ShaderNodeSeparateColor"); L.new(n.outputs[0], q.inputs[0]); mm = N.new("ShaderNodeMath"); mm.operation = "MULTIPLY"; mm.inputs[1].default_value = m["rough" if key == "roughMap" else "metal"]; L.new(q.outputs[ch], mm.inputs[0]); L.new(mm.outputs[0], b.inputs[inp])
        if m["normal"]: n = tex(m["normal"], True); q = N.new("ShaderNodeNormalMap"); q.uv_map = "uv1" if m["normal"]["uv"] == 1 else "uv"; q.inputs[0].default_value = (m["nscale"] or [1, 1])[0]; L.new(n.outputs[0], q.inputs[1]); L.new(q.outputs[0], b.inputs["Normal"])
        if (m["name"] or "") in ("dune", "limestone"): # wind ripples and grain on sand; fine pitted grain on limestone
            ge = N.new("ShaderNodeNewGeometry"); n = N.new("ShaderNodeTexNoise"); n.inputs["Detail"].default_value = 12; n.inputs["Roughness"].default_value = 0.7; bp = N.new("ShaderNodeBump")
            if m["name"] == "dune":
                n.inputs["Scale"].default_value = 9; wv = N.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = 1.9; wv.inputs["Distortion"].default_value = 5.5; wv.inputs["Detail"].default_value = 3; wv.inputs["Detail Scale"].default_value = 0.6; mp = N.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, 0.6); L.new(ge.outputs["Position"], mp.inputs[0]); L.new(mp.outputs[0], wv.inputs["Vector"]); ad = N.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = 0.35; L.new(n.outputs[0], ad.inputs[0]); L.new(wv.outputs["Fac"], ad.inputs[2]); L.new(ad.outputs[0], bp.inputs["Height"]); bp.inputs["Strength"].default_value = 0.75; bp.inputs["Distance"].default_value = 0.022
            else: n.inputs["Scale"].default_value = 3.2; L.new(n.outputs[0], bp.inputs["Height"]); n.inputs["Roughness"].default_value = 0.55; n.inputs["Detail"].default_value = 6; bp.inputs["Strength"].default_value = 0.3; bp.inputs["Distance"].default_value = 0.04
            L.new(ge.outputs["Position"], n.inputs["Vector"])
            # far away the fine relief is smaller than a pixel and only makes noise: fade it out with distance
            cd = N.new("ShaderNodeCameraData"); fa = N.new("ShaderNodeMapRange"); fa.inputs[1].default_value = 7; fa.inputs[2].default_value = 34; fa.inputs[3].default_value = bp.inputs["Strength"].default_value; fa.inputs[4].default_value = 0.02; L.new(cd.outputs["View Distance"], fa.inputs[0]); L.new(fa.outputs[0], bp.inputs["Strength"])
            if b.inputs["Normal"].links:
                nm = b.inputs["Normal"].links[0].from_node
                if nm.type == "NORMAL_MAP": fb = N.new("ShaderNodeMapRange"); fb.inputs[1].default_value = 7; fb.inputs[2].default_value = 34; fb.inputs[3].default_value = nm.inputs[0].default_value; fb.inputs[4].default_value = 0.08; L.new(cd.outputs["View Distance"], fb.inputs[0]); L.new(fb.outputs[0], nm.inputs[0])
                L.new(b.inputs["Normal"].links[0].from_socket, bp.inputs["Normal"])
            L.new(bp.outputs[0], b.inputs["Normal"])
        if (m["name"] or "") == "ocean": # small wind waves on top of the swell, fading towards the horizon
            ge = N.new("ShaderNodeNewGeometry"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1.6; n.inputs["Detail"].default_value = 7; n.inputs["Roughness"].default_value = 0.62; mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1.9, 1); L.new(ge.outputs["Position"], mp.inputs[0]); L.new(mp.outputs[0], n.inputs["Vector"]); bp = N.new("ShaderNodeBump"); bp.inputs["Distance"].default_value = 0.22; L.new(n.outputs[0], bp.inputs["Height"]); cd = N.new("ShaderNodeCameraData"); fa = N.new("ShaderNodeMapRange"); fa.inputs[1].default_value = 8; fa.inputs[2].default_value = 220; fa.inputs[3].default_value = 0.85; fa.inputs[4].default_value = 0.12; L.new(cd.outputs["View Distance"], fa.inputs[0]); L.new(fa.outputs[0], bp.inputs["Strength"]); L.new(bp.outputs[0], b.inputs["Normal"]); b.inputs["IOR"].default_value = 1.33; b.inputs["Roughness"].default_value = 0.07
        if m["sheen"] > 0:
            hs = N.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = 0.95; hs.inputs["Value"].default_value = 0.88
            if cur: L.new(cur, hs.inputs["Color"]); L.new(hs.outputs[0], b.inputs["Base Color"])
            s.skin(N, L, b, hs)
            b.inputs["Subsurface Weight"].default_value = 0.16; b.inputs["Subsurface Radius"].default_value = (1, 0.35, 0.2); b.inputs["Subsurface Scale"].default_value = 0.012; b.inputs["Specular IOR Level"].default_value = 0.4; [setattr(nn.inputs[0], "default_value", 0.9) for nn in N if nn.type == "NORMAL_MAP"]
        elif skinned and any(w in (m["name"] or "").lower() for w in ("hair", "beard", "moustache")): s.hair(N, L, b)
        elif skinned and any(w in (m["name"] or "").lower() for w in ("topmat", "bottommat", "material", "cloth", "linen", "dress", "bottom", "top")): s.cloth(N, L, b)
        elif skinned and not m["roughMap"]: b.inputs["Sheen Weight"].default_value = 0.12; b.inputs["Specular IOR Level"].default_value = 0.3
        if m["sheen"] > 0: # the inside of the mouth, nostrils and lids is dark
            cv = N.new("ShaderNodeAttribute"); cv.attribute_name = "cav"; src = b.inputs["Base Color"].links[0].from_socket if b.inputs["Base Color"].links else None
            if src: q2 = N.new("ShaderNodeMath"); q2.operation = "POWER"; q2.inputs[1].default_value = 1.2; L.new(cv.outputs["Fac"], q2.inputs[0]); cc = N.new("ShaderNodeCombineColor"); [L.new(q2.outputs[0], cc.inputs[i]) for i in range(3)]; L.new(mul(src, cc.outputs[0]), b.inputs["Base Color"])
        if any(w in (m["name"] or "").lower() for w in ("hair", "beard", "moustache", "brow")): b.inputs["Specular IOR Level"].default_value = 0.3; b.inputs["Roughness"].default_value = 0.5; b.inputs["Sheen Weight"].default_value = 0
        if m["trans"] > 0: b.inputs["Transmission Weight"].default_value = m["trans"]
        em = m["emissive"] or [0, 0, 0]
        if m["type"] == "MeshBasicMaterial" or (m["emit"] and max(em) > 0):
            e = "Emission Color"; basic = m["type"] == "MeshBasicMaterial"
            if basic: b.inputs["Base Color"].default_value = (0, 0, 0, 1); [L.remove(l) for l in list(b.inputs["Base Color"].links)]
            if basic and max(c) > 2.4: c = [x * 2.4 / max(c) for x in c]
            src = cur if basic else (tex(m["emissiveMap"], False).outputs[0] if m["emissiveMap"] else None)
            if src: L.new(src if basic else mul(src, em), b.inputs[e])
            else: b.inputs[e].default_value = (*(c if basic else em), 1)
            b.inputs["Emission Strength"].default_value = 1 if basic else m["emit"]
        a = None
        if mapn and (m["transparent"] or m["alphaTest"] > 0): a = mapn.outputs[1]
        if a is not None and m["alphaTest"] > 0: q = N.new("ShaderNodeMath"); q.operation = "GREATER_THAN"; q.inputs[1].default_value = m["alphaTest"]; L.new(a, q.inputs[0]); a = q.outputs[0]
        if a is not None: L.new(a, b.inputs["Alpha"])
        elif m["transparent"] and m["opacity"] < 0.97: b.inputs["Alpha"].default_value = m["opacity"]
        sh = b.outputs[0]
        if "needle" in (m["name"] or "").lower() and cur: # leaves let light through
            tl = N.new("ShaderNodeBsdfTranslucent"); L.new(cur, tl.inputs[0]); mx = N.new("ShaderNodeMixShader"); mx.inputs[0].default_value = 0.4; tp = N.new("ShaderNodeBsdfTransparent"); m2 = N.new("ShaderNodeMixShader"); L.new(b.outputs[0], mx.inputs[1]); L.new(tl.outputs[0], mx.inputs[2]); al = b.inputs["Alpha"].links[0].from_socket if b.inputs["Alpha"].links else None
            if al: L.new(al, m2.inputs[0]); L.new(tp.outputs[0], m2.inputs[1]); L.new(mx.outputs[0], m2.inputs[2]); L.remove(b.inputs["Alpha"].links[0]); sh = m2.outputs[0]
            else: sh = mx.outputs[0]
        s.fog(nt, sh, outn)
        if a is not None and m["alphaTest"] > 0 and s.d["fog"] and s.d["fog"]["d"] > 0: # cut-out leaves and grass: no haze on the holes, or it piles up layer by layer and trees turn white
            hz = outn.inputs[0].links[0].from_socket; t0 = N.new("ShaderNodeBsdfTransparent"); m0 = N.new("ShaderNodeMixShader"); L.new(a, m0.inputs[0]); L.new(t0.outputs[0], m0.inputs[1]); L.new(hz, m0.inputs[2]); L.new(m0.outputs[0], outn.inputs[0])
        return M
    def beam(s, k, bl):
        """a column of light: adds to what is behind it, brightest at its foot, with running rings"""
        M = s.mat.get(k)
        if M is None:
            M = s.mat[k] = bpy.data.materials.new("beam"); M.use_nodes = True; nt = M.node_tree; N, L = nt.nodes, nt.links; N.remove(N["Principled BSDF"]); u = N.new("ShaderNodeUVMap"); u.uv_map = "uv"; sp = N.new("ShaderNodeSeparateXYZ"); L.new(u.outputs[0], sp.inputs[0]); w = N.new("ShaderNodeMath"); w.operation = "MULTIPLY_ADD"; w.inputs[1].default_value = -60; w.name = "phase"; L.new(sp.outputs[1], w.inputs[0]); sn = N.new("ShaderNodeMath"); sn.operation = "SINE"; L.new(w.outputs[0], sn.inputs[0]); a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = 0.3; a.inputs[2].default_value = 0.65; L.new(sn.outputs[0], a.inputs[0]); b = N.new("ShaderNodeMath"); b.operation = "MULTIPLY"; L.new(a.outputs[0], b.inputs[0]); iv = N.new("ShaderNodeMath"); iv.operation = "SUBTRACT"; iv.inputs[0].default_value = 1; L.new(sp.outputs[1], iv.inputs[1]); L.new(iv.outputs[0], b.inputs[1]); c = N.new("ShaderNodeMath"); c.operation = "MULTIPLY"; c.name = "power"; L.new(b.outputs[0], c.inputs[0])
            e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (0.30, 0.72, 1, 1); L.new(c.outputs[0], e.inputs[1]); t = N.new("ShaderNodeBsdfTransparent"); ad = N.new("ShaderNodeAddShader"); L.new(e.outputs[0], ad.inputs[0]); L.new(t.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], N["Material Output"].inputs[0])
        M.node_tree.nodes["phase"].inputs[2].default_value = -bl["t"] * 30; M.node_tree.nodes["power"].inputs[1].default_value = 0.95 * bl["p"]; return M
    def fog(s, nt, sh, outn):
        f = s.d["fog"]
        if not f or f["d"] <= 0: nt.links.new(sh, outn.inputs[0]); return
        N, L = nt.nodes, nt.links; c = N.new("ShaderNodeCameraData"); a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY"; a.inputs[1].default_value = f["d"]; L.new(c.outputs[2], a.inputs[0]); b = N.new("ShaderNodeMath"); b.operation = "POWER"; b.inputs[1].default_value = 2; L.new(a.outputs[0], b.inputs[0]); e = N.new("ShaderNodeMath"); e.operation = "MULTIPLY"; e.inputs[1].default_value = -1; L.new(b.outputs[0], e.inputs[0]); x = N.new("ShaderNodeMath"); x.operation = "EXPONENT"; L.new(e.outputs[0], x.inputs[0]); o = N.new("ShaderNodeMath"); o.operation = "SUBTRACT"; o.inputs[0].default_value = 1; L.new(x.outputs[0], o.inputs[1]); lp = N.new("ShaderNodeLightPath"); z = N.new("ShaderNodeMath"); z.operation = "MULTIPLY"; L.new(o.outputs[0], z.inputs[0]); L.new(lp.outputs[0], z.inputs[1]); em = N.new("ShaderNodeEmission"); em.inputs[0].default_value = (*f["color"], 1); mx = N.new("ShaderNodeMixShader"); L.new(z.outputs[0], mx.inputs[0]); L.new(sh, mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], outn.inputs[0])
    def mountain(s, N, L, h, b):
        g = N.new("ShaderNodeNewGeometry"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Position"], sp.inputs[0]); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 0.12; n.inputs["Detail"].default_value = 12; n.inputs["Roughness"].default_value = 0.62; L.new(g.outputs["Position"], n.inputs["Vector"])
        r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = -5; r.inputs[2].default_value = h - 5; L.new(sp.outputs[2], r.inputs[0]); a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = 0.7; a.inputs[2].default_value = -0.35; L.new(n.outputs[0], a.inputs[0]); q = N.new("ShaderNodeMath"); q.operation = "ADD"; L.new(r.outputs[0], q.inputs[0]); L.new(a.outputs[0], q.inputs[1])
        ns = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Normal"], ns.inputs[0]); st = N.new("ShaderNodeMath"); st.operation = "MULTIPLY_ADD"; st.inputs[1].default_value = -0.45; st.inputs[2].default_value = 0.33; L.new(ns.outputs[2], st.inputs[0]); q2 = N.new("ShaderNodeMath"); q2.operation = "ADD"; L.new(q.outputs[0], q2.inputs[0]); L.new(st.outputs[0], q2.inputs[1])
        cr = N.new("ShaderNodeValToRGB"); e = cr.color_ramp.elements; e[0].position = 0.22; e[0].color = (0.045, 0.10, 0.018, 1); e[1].position = 0.86; e[1].color = (0.30, 0.20, 0.15, 1); x = e.new(0.40); x.color = (0.11, 0.16, 0.035, 1); x = e.new(0.52); x.color = (0.14, 0.09, 0.055, 1); L.new(q2.outputs[0], cr.inputs[0])
        n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 0.9; n2.inputs["Detail"].default_value = 14; n2.inputs["Roughness"].default_value = 0.7; L.new(g.outputs["Position"], n2.inputs["Vector"]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.9; bp.inputs["Distance"].default_value = 1.6; L.new(n2.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); return cr.outputs[0]
    def natural(s, N, L, x):
        a = N.new("ShaderNodeSeparateColor"); a.mode = "HSV"; L.new(x, a.inputs[0]); c = N.new("ShaderNodeCombineColor"); c.mode = "HSV"; L.new(a.outputs[0], c.inputs[0])
        def m(op, x, y): n = N.new("ShaderNodeMath"); n.operation = op; [L.new(v, n.inputs[i]) if hasattr(v, "node") else setattr(n.inputs[i], "default_value", v) for i, v in enumerate((x, y))]; return n.outputs[0]
        q = a.outputs[1]; L.new(m("MINIMUM", q, 0.965), c.inputs[1]); v = a.outputs[2]; L.new(m("MULTIPLY", m("DIVIDE", v, m("POWER", m("ADD", m("MULTIPLY", v, v), 1), 0.5)), m("SUBTRACT", 1, m("MULTIPLY", m("POWER", q, 3), 0.42))), c.inputs[2]); return c.outputs[0]
    def noise(s, N, L, scale, detail=6, rough=0.6, stretch=None):
        """noise fixed to the texture of a moving body"""
        u = N.new("ShaderNodeUVMap"); u.uv_map = "uv"; n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough
        if stretch: mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (*stretch, 1); L.new(u.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], n.inputs["Vector"])
        else: L.new(u.outputs[0], n.inputs["Vector"])
        return n.outputs[0]
    def rng(s, N, L, x, a, b, lo=0.3, hi=0.7):
        r = N.new("ShaderNodeMapRange"); [setattr(r.inputs[i + 1], "default_value", v) for i, v in enumerate((lo, hi, a, b))]; L.new(x, r.inputs[0]); return r.outputs[0]
    def bump(s, N, L, b, h, strength, dist):
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = strength; bp.inputs["Distance"].default_value = dist; L.new(h, bp.inputs["Height"])
        if b.inputs["Normal"].links: L.new(b.inputs["Normal"].links[0].from_socket, bp.inputs["Normal"])
        L.new(bp.outputs[0], b.inputs["Normal"])
    def skin(s, N, L, b, hs):
        """pores, fine creases, uneven colour and uneven shine: bare skin is never one smooth coat of paint"""
        L.new(s.rng(N, L, s.noise(N, L, 38, 5), 0.86, 1.06), hs.inputs["Saturation"]); L.new(s.rng(N, L, s.noise(N, L, 90, 6, 0.7), 0.7, 0.85), hs.inputs["Value"])
        L.new(s.rng(N, L, s.noise(N, L, 60, 4), 0.42, 0.62), b.inputs["Roughness"])
        v = N.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 620; u = N.new("ShaderNodeUVMap"); u.uv_map = "uv"; L.new(u.outputs[0], v.inputs["Vector"]); s.bump(N, L, b, v.outputs["Distance"], 0.22, 0.0009); s.bump(N, L, b, s.noise(N, L, 170, 7, 0.65), 0.3, 0.0016)
    def hair(s, N, L, b):
        s.bump(N, L, b, s.noise(N, L, 60, 5, 0.6, (9, 0.6)), 0.6, 0.004)
    def cloth(s, N, L, b):
        """soft creases and the grain of woven thread"""
        s.bump(N, L, b, s.noise(N, L, 9, 4, 0.5), 0.35, 0.012); s.bump(N, L, b, s.noise(N, L, 420, 2, 0.5), 0.35, 0.0012); b.inputs["Sheen Weight"].default_value = 0.07; b.inputs["Specular IOR Level"].default_value = 0.1; b.inputs["Roughness"].default_value = max(0.88, b.inputs["Roughness"].default_value)
        # maps would undo the values above: keep cloth matte, and only real metal (buckles, studs) metallic
        for inp, lo, hi, to in (("Roughness", 0, 1, (0.8, 1)), ("Metallic", 0.6, 0.9, (0, 1))):
            if b.inputs[inp].links: r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi; r.inputs[3].default_value, r.inputs[4].default_value = to; L.new(b.inputs[inp].links[0].from_socket, r.inputs[0]); L.new(r.outputs[0], b.inputs[inp])
    def build(s, id, g, weld):
        """a mesh; welded ones (people) keep one vertex per place so they can be smoothed"""
        p = up3(fl(g["pos"], 3)); n = len(p); idx = np.frombuffer(base64.b64decode(g["idx"]), np.uint32).astype(np.int64) if g["idx"] else np.arange(n); a, k = g["range"]; idx = idx[a:a + k] if k >= 0 else idx[a:]; idx = idx[: len(idx) // 3 * 3]; tri = idx.reshape(-1, 3); mi = np.zeros(len(tri), np.int32)
        for q in g["groups"]: mi[(q["start"] - a) // 3:(q["start"] - a + min(q["count"], 1 << 40)) // 3] = q.get("materialIndex", 0)
        first = np.arange(n); inv = first
        if weld: key = np.round(fl(g["pos"], 3) * 1e4 if np.ptp(fl(g["pos"], 3)) < 10 else fl(g["pos"], 3) * 1e2).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
        vt = inv[tri]; ok = (vt[:, 0] != vt[:, 1]) & (vt[:, 1] != vt[:, 2]) & (vt[:, 0] != vt[:, 2]); tri, vt, mi = tri[ok], vt[ok], mi[ok]
        if weld: srt = np.sort(vt, 1); _, u = np.unique(srt, axis=0, return_index=True); u = np.sort(u); tri, vt, mi = tri[u], vt[u], mi[u]
        m = bpy.data.meshes.new(id[:20]); m.vertices.add(len(first)); m.vertices.foreach_set("co", p[first].ravel()); m.loops.add(vt.size); m.loops.foreach_set("vertex_index", vt.ravel().astype(np.int32)); m.polygons.add(len(vt)); m.polygons.foreach_set("loop_start", np.arange(0, vt.size, 3, dtype=np.int32)); m.polygons.foreach_set("material_index", mi); lp = tri.ravel()
        for nm in ("uv", "uv1"):
            if g[nm]: m.uv_layers.new(name=nm).data.foreach_set("uv", fl(g[nm], 2)[lp].ravel())
        if g["col"]: m.attributes.new("col", "FLOAT_COLOR", "CORNER").data.foreach_set("color", fl(g["col"], 4)[lp].ravel())
        a = m.attributes.new("cav", "FLOAT", "CORNER"); a.data.foreach_set("value", fl(g["cav"], 1)[lp].ravel() if g["cav"] else np.ones(len(lp), np.float32))
        m.update(calc_edges=True); m.polygons.foreach_set("use_smooth", np.ones(len(vt), bool)); 
        if not weld and g["nor"]: m.normals_split_custom_set(up3(fl(g["nor"], 3))[lp].tolist())
        return m, first
    def frame(s, d, f):
        for k, v in d["images"].items(): s.image(k, v)
        s.geo.update(d["geos"]); sc = s.sc; seen = set()
        for o in d["objs"]:
            b0 = o["mats"][0]["bl"] or {}
            if b0.get("kind") == "mountain":
                if "vesuvius" not in s.mesh: s.mesh["vesuvius"] = 1; s.vesuvius(b0)
                continue
            [s.material(q, False) for q in o["mats"] if (q["bl"] or {}).get("kind") == "beam"]
            dyn = "def" in o; key = (o["geo"], dyn, o["id"] if dyn else "", tuple(m["id"] for m in o["mats"])); 
            if key not in s.mesh:
                m, first = s.build(o["geo"], s.geo[o["geo"]], dyn or ("inst" in o and o["mats"][0]["vc"]))
                for q in o["mats"]: m.materials.append(s.material(q, dyn))
                s.mesh[key] = (m, first)
            m, first = s.mesh[key]
            if not dyn and s.still.get(o["id"]) == (o.get("inst") or str(o["m"]), key, o["cast"]): seen.update((o["id"], i) for i in range(s.count[o["id"]])); continue # nothing moved: thousands of trees and stones are not touched again
            if not dyn: s.still[o["id"]] = (o.get("inst") or str(o["m"]), key, o["cast"])
            ms = [M4(o["m"])] if "inst" not in o else [M4(x) for x in fl(o["inst"], 16)]
            s.count[o["id"]] = len(ms)
            for i, w in enumerate(ms):
                ok = (o["id"], i); seen.add(ok); b = s.obj.get(ok)
                if b is None: b = s.obj[ok] = bpy.data.objects.new(o["name"] or "o", m); sc.collection.objects.link(b); 
                if b.data is not m: b.data = m
                if dyn and not b.modifiers and not (o["mats"][0]["alphaTest"] > 0 or o["mats"][0]["transparent"]) and (len(m.polygons) > 12 or "sam_dump" in sys.argv[1]) and len(m.polygons) < 40000 and s.smooth + len(m.polygons) < SUBMAX: s.smooth += len(m.polygons); q = b.modifiers.new("smooth", "SUBSURF"); q.levels = 0; q.render_levels = 1; q.uv_smooth = "PRESERVE_BOUNDARIES"
                b.hide_render = False; b.visible_shadow = bool(o["cast"])
                if not dyn: w = UP @ w @ UP.inverted(); (b.matrix_world != w) and setattr(b, "matrix_world", w)
            if dyn:
                m.vertices.foreach_set("co", up3(fl(o["def"]["pos"], 3))[first].ravel()); m.update()
        for k, b in s.obj.items():
            if k not in seen: s.still.pop(k[0], None); b.hide_render = True
        s.light(d); s.sprites(d); s.points(d); c = d["cam"]; cd = s.cam.data; s.cam.matrix_world = UP @ M4(c["m"]); cd.lens = 12 / math.tan(math.radians(c["fov"]) / 2); cd.clip_start = 0.03; cd.clip_end = 2500; df = (d["look"] or {}).get("dof")
        cd.dof.use_dof = bool(df)
        if df: fm = cd.lens / 1000; dia = float(os.environ.get("DOF", 0.25)) * 2 * df["max"] / 720 * 0.024 * W / H * 0.75; cd.dof.focus_distance = df["focus"]; cd.dof.aperture_fstop = max(0.3, fm * fm / (df["focus"] * dia))
        sc.render.filepath = os.path.abspath(f"{O}/f{f:05d}.png"); sc.cycles.seed = f; bpy.ops.render.render(write_still=True)
    def light(s, d):
        for i, l in enumerate(d["lights"]):
            if l["type"] == "HemisphereLight" or l["type"] == "AmbientLight": continue
            if s.sundir and l["type"] == "DirectionalLight" and not l["cast"]: continue # outdoors there is one sun; the sky fills the shade
            while len(s.lights) <= i: s.lights.append(None)
            kind = {"DirectionalLight": "SUN", "PointLight": "POINT", "SpotLight": "SPOT", "RectAreaLight": "AREA"}.get(l["type"], "POINT"); L = s.lights[i]
            if L is None: q = bpy.data.lights.new("l", kind); L = s.lights[i] = bpy.data.objects.new("l", q); s.sc.collection.objects.link(L)
            q = L.data; q.color = [1 + (x - 1) * 0.6 for x in l["color"]]; p = Vector((l["pos"][0], -l["pos"][2], l["pos"][1])); L.location = p
            if kind == "SUN": t = l["to"] or [0, 0, 0]; v = Vector((t[0], -t[2], t[1])) - p; L.rotation_euler = v.to_track_quat("-Z", "Y").to_euler(); q.energy = l["I"] * (1.0 if l["cast"] else 0.3); q.angle = math.radians(2.2 if l["cast"] else 40)
            if kind == "SUN" and s.sundir: L.rotation_euler = (-s.sundir).to_track_quat("-Z", "Y").to_euler(); q.angle = math.radians(0.6); q.energy = SUNE; q.color = (1, 0.93, 0.82)
            if kind != "SUN": q.energy = l["I"] * 4 * math.pi * (0.6 if kind == "POINT" else 1); q.shadow_soft_size = 1.1 if l["I"] >= 20 else 0.12
    def cloudmat(s, col, add, soft=False, thin=False):
        k = ("puff", tuple(round(x, 2) for x in col), add, soft, thin)
        if k in s.mat: return s.mat[k]
        M = bpy.data.materials.new("puff"); M.use_nodes = True; nt = M.node_tree; b = nt.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = 1; b.inputs["Specular IOR Level"].default_value = 0
        if add: b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = 6
        if thin: b.inputs["Emission Color"].default_value = (1, 1, 1, 1); b.inputs["Emission Strength"].default_value = 0.12 # mist glows a little instead of going grey
        if soft:
            N, L = nt.nodes, nt.links; w = N.new("ShaderNodeLayerWeight"); w.inputs[0].default_value = 0.5; mr = N.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"; mr.inputs[1].default_value = 0.92; mr.inputs[2].default_value = 0.35 if not thin else 0.0; mr.inputs[3].default_value = 0; mr.inputs[4].default_value = 0.92 if not thin else 0.16; L.new(w.outputs[1], mr.inputs[0]); L.new(mr.outputs[0], b.inputs["Alpha"])
            n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.2; n.inputs["Detail"].default_value = 8; n.inputs["Roughness"].default_value = 0.65; tc = N.new("ShaderNodeTexCoord"); L.new(tc.outputs["Object"], n.inputs["Vector"]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.8 if not thin else 0; bp.inputs["Distance"].default_value = 0.25; L.new(n.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
            if thin: # a wisp: gaussian from the middle to the rim, broken up by noise
                def mth(op, x, y): q = N.new("ShaderNodeMath"); q.operation = op; (L.new(x, q.inputs[0]) if not isinstance(x, (int, float)) else setattr(q.inputs[0], "default_value", x)); (L.new(y, q.inputs[1]) if not isinstance(y, (int, float)) else setattr(q.inputs[1], "default_value", y)); return q.outputs[0]
                nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.7; nz.inputs["Detail"].default_value = 5; g_ = N.new("ShaderNodeNewGeometry"); vm = N.new("ShaderNodeVectorMath"); vm.operation = "SCALE"; vm.inputs[3].default_value = 5; L.new(g_.outputs["Position"], vm.inputs[0]); L.new(vm.outputs[0], nz.inputs["Vector"])
                w = mth("MULTIPLY", mth("POWER", mth("SUBTRACT", 1.0, w.outputs[1]), 4.0), mth("MAXIMUM", mth("MULTIPLY", mth("SUBTRACT", nz.outputs[0], 0.32), 0.62), 0.0)); L.new(w, b.inputs["Alpha"])
        s.mat[k] = M; return M
    def sprites(s, d):
        """smoke is a crowd of billowed balls: real light and shadow, no flat cards"""
        if d["sprites"] and "ball" not in s.mesh:
            L = []
            for v in range(5):
                bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=1); o = bpy.context.object; t = bpy.data.textures.new("b%d" % v, "CLOUDS"); t.noise_scale = 0.8; t.noise_depth = 3; q = o.modifiers.new("d", "DISPLACE"); q.texture = t; q.strength = 0.55; q.mid_level = 0.55; e = bpy.data.objects.new("e%d" % v, None); e.location = (v * 7.3, 3, 1); s.sc.collection.objects.link(e); q.texture_coords = "OBJECT"; q.texture_coords_object = e; t2 = bpy.data.textures.new("c%d" % v, "CLOUDS"); t2.noise_scale = 0.24; t2.noise_depth = 4; q2 = o.modifiers.new("d2", "DISPLACE"); q2.texture = t2; q2.strength = 0.26; q2.mid_level = 0.5; q2.texture_coords = "OBJECT"; q2.texture_coords_object = e; bpy.context.view_layer.update(); m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m.polygons.foreach_set("use_smooth", np.ones(len(m.polygons), bool)); L.append(m); bpy.data.objects.remove(o)
            s.mesh["ball"] = L
            bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1); o = bpy.context.object; m = s.mesh["mist"] = o.data; m.polygons.foreach_set("use_smooth", np.ones(len(m.polygons), bool)); bpy.data.objects.remove(o) # small puffs: smooth, fading to nothing at the rim
        live = set()
        for p in d["sprites"]:
            M = M4(p["m"]); W0 = M.to_scale()[0]
            if p["add"] and W0 < 5: continue # a lamp glow: the light itself is in the scene
            col = p["color"] if p["add"] else [sum(p["color"]) / 3 * 0.65 + x * 0.35 for x in p["color"]]; mt = s.cloudmat(col, p["add"], not p["add"], W0 < 5); live.add(p["id"]); rec = s.puffs.get(p["id"])
            if rec is None: n = len(s.puffs); o = bpy.data.objects.new("p", s.mesh["ball"][n % 5] if W0 >= 5 else s.mesh["mist"]); o.visible_shadow = W0 >= 5; (not o.data.materials) and o.data.materials.append(mt); o.material_slots[0].link = "OBJECT"; s.sc.collection.objects.link(o); rec = s.puffs[p["id"]] = (o, n)
            o, n = rec; o.material_slots[0].material = mt; sz = W0 * (0.1 if p["add"] else 0.56 if W0 > 5 else 0.85) * min(1, p["op"] / 0.55) ** 0.5; o.matrix_world = Matrix.LocRotScale(UP @ M.translation, Matrix.Rotation(p["rot"] + n, 3, (0.4, 0.5, 0.77)).to_quaternion(), Vector((sz, sz, sz))); o.hide_render = False
        for k, (o, n) in s.puffs.items():
            if k not in live: o.hide_render = True
    def points(s, d):
        if s.flakes: s.flakes.hide_render = True
        if not d["points"]: return
        P = d["points"][0]; u = P["u"]; p = fl(P["pos"], 3).astype(float); B = u["B"]; c = np.array(d["cam"]["m"][12:15]) * [1, 1, 1]; q = p + np.array(u["w"]) * u["t"]; q = np.mod(q - c + B / 2, B) - B / 2 + c; keep = (np.linalg.norm(q - c, axis=1) > 4.5) & (np.linalg.norm(q - c, axis=1) < B * 0.5); q[~keep] = [0, -500, 0]; n = len(q)
        r = (u["S"] or 0.03) * (0.45 if (u["br"] or 1) > 0.5 else 0.2); g_ = (1 + 5 ** 0.5) / 2; tet = np.array([[-1, g_, 0], [1, g_, 0], [-1, -g_, 0], [1, -g_, 0], [0, -1, g_], [0, 1, g_], [0, -1, -g_], [0, 1, -g_], [g_, 0, -1], [g_, 0, 1], [-g_, 0, -1], [-g_, 0, 1]]) / 1.9 * r; v = (up3(q)[:, None] + tet[None]).reshape(-1, 3); 
        if not s.flakes: fc = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]); m = bpy.data.meshes.new("fl"); m.from_pydata(v.tolist(), [], (np.arange(n)[:, None, None] * 12 + fc[None]).reshape(-1, 3).tolist()); m.polygons.foreach_set("use_smooth", np.ones(len(m.polygons), bool)); m.materials.append(s.cloudmat([u["br"] or 0.9] * 3, False)); s.flakes = bpy.data.objects.new("fl", m); s.sc.collection.objects.link(s.flakes)
        s.flakes.data.vertices.foreach_set("co", v.ravel().astype(np.float32)); s.flakes.data.update(); s.flakes.hide_render = False
cur = None; S = None
for f in frames:
    if os.path.exists(f"{O}/f{f:05d}.png"): continue
    t = time.time(); d = json.load(open(f"{D}/d{f:05d}.json")); k = shot(f)
    if k != cur:
        if not d["geos"] or not d["objs"]: raise SystemExit("first frame of a shot must carry its geometry")
        S = Shot(d); cur = k
    S.frame(d, f); import resource; print("FRAME", f, resource.getrusage(resource.RUSAGE_SELF).ru_maxrss >> 20, "GB", round(time.time() - t, 1), "s", flush=True)
