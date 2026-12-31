"""bleed.py <in.glb> <out.glb> <material,...> [px]: paints the space around the UV islands with the island's own edge colour, so no dark dots show along the seams of clothes"""
import sys, json, struct, io, numpy as np
from PIL import Image, ImageDraw
b = open(sys.argv[1], "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; want = sys.argv[3].split(","); R = int(sys.argv[4]) if len(sys.argv) > 4 else 40
def acc(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; d = {5126: "<f4", 5123: "<u2", 5121: "u1", 5125: "<u4"}[a["componentType"]]; k = {"VEC3": 3, "VEC2": 2, "SCALAR": 1}[a["type"]]
    o = v.get("byteOffset", 0) + a.get("byteOffset", 0); s = v.get("byteStride") or np.dtype(d).itemsize * k
    return np.stack([np.frombuffer(B, d, k, o + q * s) for q in range(a["count"])])
new = {}
for mi, m in enumerate(j["materials"]):
    if m["name"] not in want: continue
    ii = j["textures"][m["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]; vi = j["images"][ii]["bufferView"]; v = j["bufferViews"][vi]
    src = Image.open(io.BytesIO(B[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]])); im = src.convert("RGB"); w, h = im.size; K = Image.new("L", (w, h)); D = ImageDraw.Draw(K)
    for me in j["meshes"]:
        for p in me["primitives"]:
            if p["material"] != mi: continue
            u = acc(p["attributes"]["TEXCOORD_0"]) % 1.0000001 * [w, h]
            for t in acc(p["indices"]).ravel().reshape(-1, 3): D.polygon([tuple(u[q]) for q in t], fill=255)
    k = np.asarray(K) > 0; e = k.copy()
    for _ in range(7): e = e & np.roll(e, 1, 0) & np.roll(e, -1, 0) & np.roll(e, 1, 1) & np.roll(e, -1, 1)  # the outermost pixels are already mixed with the background
    x = np.asarray(im, np.float32).copy(); x0 = x.copy(); k = e; print(m["name"], im.size, src.mode, f"islands {k.mean():.2f}")
    for _ in range(R):
        s = np.zeros_like(x); c = np.zeros(k.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): q = np.roll(k, (dy, dx), (0, 1)); c += q; s += np.roll(x, (dy, dx), (0, 1)) * q[..., None]
        g = (c > 0) & ~k; x[g] = s[g] / c[g][:, None]; k = k | g
    x[~k] = x0[e].mean(0); f = io.BytesIO(); Image.fromarray(x.clip(0, 255).astype(np.uint8)).save(f, "PNG"); j["images"][ii]["mimeType"] = "image/png"; new[vi] = f.getvalue()
out = bytearray()
for i, w in enumerate(j["bufferViews"]): d = new.get(i) or B[w.get("byteOffset", 0):w.get("byteOffset", 0) + w["byteLength"]]; out += b"\0" * (-len(out) % 4); w["byteOffset"] = len(out); w["byteLength"] = len(d); out += d
out += b"\0" * (-len(out) % 4); j["buffers"] = [{"byteLength": len(out)}]; J = json.dumps(j).encode(); J += b" " * (-len(J) % 4)
open(sys.argv[2], "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(J) + len(out)) + struct.pack("<I4s", len(J), b"JSON") + J + struct.pack("<I4s", len(out), b"BIN\0") + out)
