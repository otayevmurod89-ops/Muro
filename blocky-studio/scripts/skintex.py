"""skintex.py <original.glb> <sharpened.glb> <out.glb> [stubble]: the body picture (image 0) keeps the sharp brows and lids, gets its blotches back, pores and, for the narrator, a light stubble"""
import sys, json, struct, io, numpy as np
from PIL import Image, ImageFilter, ImageDraw
A, B, O = sys.argv[1:4]
def rd(f): d = open(f, "rb").read(); n = struct.unpack("<I", d[12:16])[0]; return json.loads(d[20:20 + n]), d[28 + n:]
def img(j, b, i): v = j["bufferViews"][j["images"][i]["bufferView"]]; return Image.open(io.BytesIO(b[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]))
ja, ba = rd(A); jb, bb = rd(B); K = next(i for i, m in enumerate(jb["materials"]) if m["name"].lower().startswith("body")); K = jb["textures"][jb["materials"][K]["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]
s = img(jb, bb, K); al = s.getchannel("A") if s.mode == "RGBA" else None; s = s.convert("RGB"); W, H = s.size; o = img(ja, ba, K).convert("RGB").resize((W, H), Image.BICUBIC); f = lambda im: np.asarray(im, np.float32) / 255; a, b = f(s), f(o); r = np.random.default_rng(4)
low = f(o.filter(ImageFilter.GaussianBlur(24))); mot = b - low; e = np.abs(f(s.convert("L").filter(ImageFilter.GaussianBlur(2))) - f(s.convert("L").filter(ImageFilter.GaussianBlur(14)))); keep = np.clip(1 - e * 14, 0, 1)[..., None]; x = a + 0.6 * mot * keep
def nz(sg, amp): z = max(1, int(sg / 1.6)); n = Image.fromarray((r.normal(0, 40, (H // z, W // z)) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sg / z)).resize((W, H), Image.BICUBIC); n = np.asarray(n, np.float32); n -= n.mean(); return n / n.std() * amp
skin = np.clip((x[..., 0] - x[..., 2]) * 6, 0, 1) * np.clip((x.max(2) - 0.3) * 4, 0, 1); x *= 1 + ((nz(1.6, 0.022) + nz(5, 0.012) + nz(40, 0.008)) * skin * keep[..., 0])[..., None]; x[..., 0] *= 1 + nz(26, 0.007) * skin
if len(sys.argv) > 4: # the shadow of a beard shaved this morning
    k = W / 4096; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u = (1600 - xx / k) / 4 * 3; v = (4000 - yy / k) / 4 * 3; sm = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1))
    m = sm(1.9 - 1.9 * np.hypot((u - 430) / 420, (v - 660) / 235)) * (1 - sm(2.6 - 2 * np.hypot((u - 430) / 128, (v - 607) / 48))) * sm((v - 520 - 0 * u) / 40 + 0.4); m = np.where((v < 850) & (u > -40) & (u < 900), m, 0)
    L = Image.new("L", (W, H), 0); D = ImageDraw.Draw(L); n = int(52000 * k); px = r.uniform(480 * k, 1580 * k, n * 2); py = r.uniform(2850 * k, 3400 * k, n * 2)
    for X, Y in zip(px, py):
        if m[int(min(Y, H - 1)), int(min(X, W - 1))] > r.random(): t = r.normal(-1.57, 0.5); l = r.uniform(3, 7) * k; D.line([X, Y, X + np.cos(t) * l, Y + np.sin(t) * l], fill=int(r.uniform(70, 190)), width=max(1, round(1.4 * k)))
    q = f(L.filter(ImageFilter.GaussianBlur(0.6)))[..., None]; x = x * (1 - 0.3 * q) + np.array([.16, .10, .07]) * 0.3 * q; x *= 1 - 0.06 * m[..., None] * np.array([1, .95, .82])
r1 = Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)); q = io.BytesIO()
if al: r1.putalpha(al); r1.save(q, "PNG")
else: r1.save(q, "JPEG", quality=92, subsampling=0)
out = bytearray(); vi = jb["images"][K]["bufferView"]
for i, v in enumerate(jb["bufferViews"]): c = q.getvalue() if i == vi else bb[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]; out += b"\0" * (-len(out) % 4); v["byteOffset"] = len(out); v["byteLength"] = len(c); out += c
out += b"\0" * (-len(out) % 4); jb["buffers"] = [{"byteLength": len(out)}]; J = json.dumps(jb).encode(); J += b" " * (-len(J) % 4); open(O, "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(J) + len(out)) + struct.pack("<I4s", len(J), b"JSON") + J + struct.pack("<I4s", len(out), b"BIN\0") + out); r1.crop((int(W * .05), int(H * .6), int(W * .45), H)).rotate(180).resize((1300, 1300), Image.LANCZOS).convert("RGB").save(O + ".jpg", quality=92)
