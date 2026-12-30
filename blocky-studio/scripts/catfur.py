"""catfur.py <in.glb> <out.glb>: a painted cartoon cat becomes a sandy Egyptian one: no glow, natural coat colours, ticked fur"""
import sys, json, struct, io, numpy as np
from PIL import Image, ImageFilter
b = open(sys.argv[1], "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
vi = j["images"][0]["bufferView"]; v = j["bufferViews"][vi]; im = Image.open(io.BytesIO(B[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]])).convert("RGB").resize((2048, 2048), Image.LANCZOS)
x = np.asarray(im, np.float32) / 255; l = x @ np.array([.3, .59, .11], np.float32); r = np.random.default_rng(2)
def streak(w, h, amp):
    a = Image.fromarray((r.normal(0, 45, (2048 // h, 2048 // w)) + 128).clip(0, 255).astype(np.uint8)).resize((2048, 2048), Image.BICUBIC); a = np.asarray(a, np.float32); a -= a.mean(); return a / a.std() * amp
def stripes():
    yy, xx = np.mgrid[0:2048, 0:2048].astype(np.float32); q = np.sin(xx / 21 + streak(200, 260, 1.5)); return np.clip(q - 0.35, 0, 1)
l = l + np.where(l < .75, streak(2, 14, .022) + streak(4, 30, .018), 0) * (l > .03) - .11 * stripes() * ((l > .2) & (l < .55))
k = [0, .06, .2, .33, .46, .7, 1]; c = np.array([(20, 15, 12), (44, 31, 22), (92, 66, 43), (134, 100, 66), (168, 132, 92), (214, 190, 156), (244, 238, 228)], np.float32) / 255
y = np.stack([np.interp(l, k, c[:, i]) for i in range(3)], -1); q = io.BytesIO(); Image.fromarray((y.clip(0, 1) * 255 + .5).astype(np.uint8)).save(q, "JPEG", quality=93, subsampling=0); j["images"][0]["mimeType"] = "image/jpeg"
for m in j["materials"]:
    p = m["pbrMetallicRoughness"]
    if m["name"] == "SomaliTexture": m["name"] = "cat hair"; m.pop("emissiveFactor"); m.pop("emissiveTexture"); p["roughnessFactor"] = .85
    elif m["name"] == "material": m["name"] = "iris"; m.pop("emissiveFactor"); p.update(metallicFactor=0, roughnessFactor=.12, baseColorFactor=[.42, .36, .06, 1])
    elif m["name"] == "Pupils.001": m["name"] = "pupil"; p.update(baseColorFactor=[.01, .01, .01, 1], roughnessFactor=.1)
out = bytearray()
for i, w in enumerate(j["bufferViews"]): d = q.getvalue() if i == vi else B[w.get("byteOffset", 0):w.get("byteOffset", 0) + w["byteLength"]]; out += b"\0" * (-len(out) % 4); w["byteOffset"] = len(out); w["byteLength"] = len(d); out += d
out += b"\0" * (-len(out) % 4); j["buffers"] = [{"byteLength": len(out)}]; J = json.dumps(j).encode(); J += b" " * (-len(J) % 4)
open(sys.argv[2], "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(J) + len(out)) + struct.pack("<I4s", len(J), b"JSON") + J + struct.pack("<I4s", len(out), b"BIN\0") + out)
