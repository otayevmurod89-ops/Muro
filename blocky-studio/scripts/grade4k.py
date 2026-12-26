"""python scripts/grade4k.py <renderdir> <dumpdir> <outdir> <f...|a-b> : colour, glow and grain on the Blender frame, 4K upscale, 4K captions"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
R, D, O, S = sys.argv[1:5]; os.makedirs(O, exist_ok=True); fr = range(*(lambda a, b: (a, b + 1))(*map(int, S.split("-")))) if "-" in S else map(int, S.split(","))
W, H = 2160, 3840; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); vig = 1 - 0.16 * np.clip(np.hypot((xx / W - .5) * .9, (yy / H - .5) * 1.1) * 1.35 - .3, 0, 1)[..., None]
for f in fr:
    q = f"{O}/f{f:05d}.jpg"; p = f"{R}/f{f:05d}.png"
    if os.path.exists(q) or not os.path.exists(p): continue
    im = Image.open(p).convert("RGB"); a = np.asarray(im, np.float32) / 255
    hot = np.clip(a.max(2, keepdims=True) - 0.86, 0, 1) * 5 * a; g = np.asarray(Image.fromarray((np.clip(hot, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(im.width / 60)), np.float32) / 255; a = 1 - (1 - np.clip(a, 0, 1)) * (1 - g * 0.22)
    a = np.clip((a - 0.02) / 0.94, 0, 1); a = a + 0.5 * (a * a * (3 - 2 * a) - a); y = (a @ np.array([.2126, .7152, .0722], np.float32))[..., None]; a = np.clip(y + (a - y) * 1.34, 0, 1)
    b = Image.fromarray((a * 255 + .5).astype(np.uint8)).resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2 if im.width < 1300 else 1.5, 70 if im.width < 1300 else 62, 2)); b = Image.fromarray(np.clip(np.asarray(b, np.float32) * vig + np.random.default_rng(f).normal(0, 1.3 if im.width < 1300 else 0.35, (H, W, 1)).astype(np.float32), 0, 255).astype(np.uint8))
    ov = f"{D}/d{f:05d}.png"
    if os.path.exists(ov): t = Image.open(ov).convert("RGBA"); t = t if t.size == (W, H) else t.resize((W, H), Image.LANCZOS); b.paste(t, (0, 0), t)
    b.save(q + ".tmp", "JPEG", quality=93, subsampling=0); os.replace(q + ".tmp", q)
