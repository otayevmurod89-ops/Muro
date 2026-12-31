"""natural_lut.py <out.cube> : tames dyes that come out too vivid (teal, red, grass) and leaves skin, wood, sand and sky nearly alone."""
import sys, colorsys
N = 33; K = 0.18                       # chroma up to K is untouched
def soft(h):                           # how much of the chroma above K is kept, by hue in degrees
    pts = [(0, .5), (10, .55), (20, .95), (60, .95), (90, .55), (145, .4), (185, .4), (207, .88), (230, .88), (250, .38), (300, .42), (350, .5), (360, .5)]
    for (a, u), (b, v) in zip(pts, pts[1:]):
        if h <= b: return u + (v - u) * (h - a) / (b - a)
with open(sys.argv[1], "w") as f:
    f.write(f"LUT_3D_SIZE {N}\n")
    for b in range(N):
        for g in range(N):
            for r in range(N):
                c = [r / (N - 1), g / (N - 1), b / (N - 1)]; ch = max(c) - min(c)
                if ch > K:
                    e = min(1, max(0, (max(c) - .68) / .17)); w = soft(colorsys.rgb_to_hsv(*c)[0] * 360); w += (1 - w) * e  # bright colours are screens and captions
                    k = (K + (ch - K) * w) / ch; y = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
                    c = [min(1, max(0, y + (v - y) * k)) for v in c]
                f.write("%.5f %.5f %.5f\n" % tuple(c))
