"""texup.py <model.onnx> <in.glb> <out.glb> [max side]: sharpens the colour pictures of a model four times with Real-ESRGAN (BSD-3); normal and roughness maps stay as they are"""
import sys, json, struct, io, numpy as np, onnxruntime as ort
from PIL import Image
M, A, O = sys.argv[1:4]; TOP = int(sys.argv[4]) if len(sys.argv) > 4 else 4096
so = ort.SessionOptions(); so.intra_op_num_threads = 4; s = ort.InferenceSession(M, so, providers=["CPUExecutionProvider"]); inp = s.get_inputs()[0]; T = 128; P = 12
def up(im):
    a = np.asarray(im.convert("RGB"), np.float32) / 255; h, w = a.shape[:2]; st = T - 2 * P; pad = np.pad(a, ((P, T), (P, T), (0, 0)), "edge"); out = np.zeros((h * 4, w * 4, 3), np.float32)
    for y in range(0, h, st):
        for x in range(0, w, st):
            t = pad[y:y + T, x:x + T]
            if np.ptp(t) < 0.02: r = np.repeat(np.repeat(t, 4, 0), 4, 1) # one flat colour
            else: r = s.run(None, {inp.name: t.transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
            r = r[P * 4:-P * 4, P * 4:-P * 4]; hh, ww = min(st * 4, h * 4 - y * 4), min(st * 4, w * 4 - x * 4); out[y * 4:y * 4 + hh, x * 4:x * 4 + ww] = r[:hh, :ww]
    return Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8))
d = open(A, "rb").read(); n = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]
import re; RX = sys.argv[5] if len(sys.argv) > 5 else "."
use = {j["textures"][m["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"] for m in j["materials"] if re.search(RX, m["name"], re.I) and "baseColorTexture" in m.get("pbrMetallicRoughness", {})}; new = {}
for i in use:
    v = j["bufferViews"][j["images"][i]["bufferView"]]; im = Image.open(io.BytesIO(b[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]])); w0 = im.size
    if max(im.size) > 2048: continue
    al = im.getchannel("A") if im.mode == "RGBA" else None; r = up(im); k = min(1, TOP / max(r.size)); r = r.resize((int(r.width * k), int(r.height * k)), Image.LANCZOS) if k < 1 else r; q = io.BytesIO()
    if al is not None and al.getextrema()[0] < 250: r.putalpha(al.resize(r.size, Image.BICUBIC)); r.save(q, "PNG"); j["images"][i]["mimeType"] = "image/png"
    else: r.save(q, "JPEG", quality=94, subsampling=0); j["images"][i]["mimeType"] = "image/jpeg"
    new[j["images"][i]["bufferView"]] = q.getvalue(); print(A.split("/")[-1], i, w0, "->", r.size, len(q.getvalue()) >> 10, "K", flush=True)
B = bytearray()
for i, v in enumerate(j["bufferViews"]):
    x = new.get(i) or b[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]; B += b"\0" * (-len(B) % 4); v["byteOffset"] = len(B); v["byteLength"] = len(x); B += x
B += b"\0" * (-len(B) % 4); j["buffers"] = [{"byteLength": len(B)}]; J = json.dumps(j).encode(); J += b" " * (-len(J) % 4)
open(O, "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(J) + len(B)) + struct.pack("<I4s", len(J), b"JSON") + J + struct.pack("<I4s", len(B), b"BIN\0") + B)
