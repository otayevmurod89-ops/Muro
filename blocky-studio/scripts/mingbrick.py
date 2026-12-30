"""grey brick of the Ming wall, 2.4 x 2.4 m, 40 x 12 cm bricks in pale rice mortar: tex/mingbrick.jpg and its normal map"""
import numpy as np
from PIL import Image, ImageFilter
N = 2048; r = np.random.default_rng(5); nx, ny = 6, 20
def fb(f, o=5):
    a = np.zeros((N, N), np.float32)
    for k in range(o):
        n = f * 2 ** k; g = r.normal(0, 1, (n, n)).astype(np.float32); g = np.pad(g, ((3, 3), (3, 3)), "wrap"); im = np.asarray(Image.fromarray(g).resize((int(N / n * (n + 6)),) * 2, Image.BICUBIC)); o0 = int(N / n * 3); a += im[o0:o0 + N, o0:o0 + N] * .55 ** k
    return a / a.std()
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); wob = fb(12) * 2.2; v = (yy + wob) / N * ny; row = np.floor(v).astype(int) % ny; u = (xx + fb(12) * 2.2) / N * nx + (row % 2) * .5; col = np.floor(u).astype(int) % nx
du = np.minimum(u % 1, 1 - u % 1) * N / nx; dv = np.minimum(v % 1, 1 - v % 1) * N / ny; d = np.minimum(du, dv); chip = r.uniform(2.5, 9, (ny, nx))[row, col] + fb(48, 4) * 2.2; m = np.clip((d - chip) / 5 + .5, 0, 1); m = m * m * (3 - 2 * m)
tone = r.normal(0, 1, (ny, nx))[row, col]; hue = r.normal(0, 1, (ny, nx))[row, col]; n1, n2, n3 = fb(5), fb(40, 5), fb(160, 3)
b = 0.47 + .045 * tone + .022 * n1 + .03 * n2 + .02 * n3; brick = np.stack([b * (1.02 + .014 * hue), b * (1.0 + .005 * hue), b * (.93 - .014 * hue)], -1); q = .66 + .03 * n2 + .03 * n3 + .02 * n1; mort = np.stack([q * 1.02, q * .985, q * .89], -1)
c = mort + (brick - mort) * m[..., None]; c *= (1 - .16 * np.clip(n1 - .9, 0, 1))[..., None]
Image.fromarray((c.clip(0, 1) * 255).astype(np.uint8)).save("public/cinema/tex/mingbrick.jpg", quality=92)
h = m * 7 + n2 * .7 * m + n3 * .45 + r.normal(0, 1.2, (ny, nx))[row, col] * m; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; z = np.ones_like(h) * 1.1; L = np.sqrt(gx ** 2 + gy ** 2 + z ** 2)
Image.fromarray(((np.stack([-gx, gy, z], -1) / L[..., None] * .5 + .5) * 255).astype(np.uint8)).save("public/cinema/tex/mingbrick_n.jpg", quality=92)
