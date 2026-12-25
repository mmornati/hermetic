"""Génère les textures de Hadal (couleur, normales, peinture/rugosité/métal). Toutes sont répétables."""
import numpy as np, cv2, sys, os
out = sys.argv[1] if len(sys.argv) > 1 else 'tex'; os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)
def fbm(n, beta, lo=1, sx=1, sy=1):
    f = np.hypot(np.fft.fftfreq(n)[:, None] * n * sy, np.fft.rfftfreq(n)[None] * n * sx); f[0, 0] = 1
    a = np.where(f < lo, 0, f ** -beta) * np.exp(2j * np.pi * rng.random((n, n // 2 + 1)))
    x = np.fft.irfft2(a, (n, n)).astype(np.float32); l, h = np.percentile(x, [1, 99]); return np.clip((x - l) / (h - l), 0, 1)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def blur(x, s): p = int(s * 3) + 1; return cv2.GaussianBlur(cv2.copyMakeBorder(x, p, p, p, p, cv2.BORDER_WRAP), (0, 0), s)[p:-p, p:-p]
def drip(src, k):
    d = src.copy(); row = np.zeros(src.shape[1], np.float32)
    for _ in range(2):
        for y in range(len(d)): row = np.maximum(src[y], row * k[y] if k.ndim > 1 else row * k); d[y] = row
    return d
mix = lambda a, b, m: a + (b - a) * m[..., None]
C = lambda *c: np.array(c, np.float32)
def save(name, col, h, paint, rough, metal, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    l = 1 / np.sqrt(dx * dx + dy * dy + 1); nrm = np.dstack([-dx * l, dy * l, l]) * .5 + .5
    w = lambda s, im, q: cv2.imwrite(f'{out}/{name}_{s}.webp', np.clip(im, 0, 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
    w('c', col, 84); w('n', nrm * 255, 88); w('m', cv2.resize(np.dstack([paint, rough, metal]) * 255, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), 86)
def scratches(n, k, L):
    s = np.zeros((n, n), np.uint8)
    for _ in range(k):
        x, y = rng.integers(0, n, 2); a = rng.random() * 6.3; l = rng.random() * L; cv2.line(s, (int(x), int(y)), (int(x + np.cos(a) * l), int(y + np.sin(a) * l)), int(rng.integers(60, 200)), 1, cv2.LINE_AA)
    return s.astype(np.float32) / 255
def painted(name, n, base, panels, strength, cut):
    big, mid, fine, tiny = fbm(n, 1.9), fbm(n, 1.35, 4), fbm(n, .9, 20), fbm(n, .3, 100)
    seam = np.zeros((n, n), np.uint8); riv = np.zeros((n, n), np.float32); dome = np.zeros((n, n), np.float32)
    if panels:
        r = n // 4
        for j in range(4):
            cv2.line(seam, (0, j * r), (n, j * r), 255, 5)
            xs = [(j % 2) * r // 2 + i * r for i in range(4) if not (j + i) % 3 == 1]
            for x in xs: cv2.line(seam, (x % n, j * r), (x % n, j * r + r), 255, 5)
            pts = [(x, y) for x in range(24, n, 48) for y in (j * r + 26, j * r + r - 26)] + [((x + s) % n, y) for x in xs for s in (-26, 26) for y in range(j * r + 26 + 48, j * r + r - 40, 48)]
            for x, y in pts: cv2.circle(riv, (int(x), int(y)), 9, 1., -1, cv2.LINE_AA)
        d = cv2.distanceTransform((riv > .5).astype(np.uint8), cv2.DIST_L2, 5); dome = np.sqrt(np.clip(d / 9, 0, 1))
        dist = cv2.distanceTransform(cv2.copyMakeBorder(255 - seam, 99, 99, 99, 99, cv2.BORDER_WRAP), cv2.DIST_L2, 5)[99:-99, 99:-99]
    else: dist = np.full((n, n), 400, np.float32)
    edge = np.exp(-dist / 16); halo = np.clip(blur(riv, 7) * 1.6, 0, 1)
    f = big * .45 + mid * .35 + fine * .2 + edge * .17 + halo * .07 + riv * .05
    chip = ss(cut, cut + .022, f); rim = np.clip(blur(chip, 3) * 2 - chip, 0, 1) * (1 - chip)
    rustn = ss(.35, .65, fbm(n, 1.1, 6)); src = np.where((chip > .5) & (np.roll(chip, -2, 0) < .5), rng.random((n, n)) ** 5, 0).astype(np.float32)
    k = (.965 + .03 * fbm(n, 1.2, 2, sx=1, sy=6)); st = drip(src * 1.3, k); st = np.clip(blur(st, 1.4) * 1.5, 0, 1) * (1 - chip)
    dirt = drip((rng.random((n, n)) > .9996).astype(np.float32) * .9, k); dirt = blur(dirt, 2.2); grime = np.clip(edge * .75 + halo * .5 + ss(.55, .95, big) * .35, 0, 1) * (.55 + .45 * mid)
    col = np.broadcast_to(base, (n, n, 3)) * (.86 + .2 * mid + .06 * tiny)[..., None]
    col = mix(col, C(48, 44, 36), grime * .75); col = mix(col, C(40, 36, 30), dirt * .5); col = mix(col, C(116, 60, 26), np.clip(st * .85 + rim * .55, 0, 1))
    met = mix(np.broadcast_to(C(92, 92, 90), (n, n, 3)) * (.7 + .5 * fine)[..., None], C(104, 52, 24) * 1., rustn) * (.75 + .5 * tiny)[..., None]; col = mix(col, met, chip)
    sc = scratches(n, 500, 120); col = col * (1 + .28 * sc)[..., None]; col = mix(col, C(10, 10, 10), np.clip(1 - dist / 3.5, 0, 1))
    h = dome * 7 - np.clip(1 - dist / 5, 0, 1) * 8 - chip * 1.5 - chip * rustn * fine * 1.6 + tiny * .35 + mid * 1.2 - sc * .5 - np.exp(-dist / 40) * 3
    rough = np.clip(.40 + .16 * mid + .1 * tiny + grime * .22 + st * .3, 0, 1); rough = rough * (1 - chip) + chip * (.42 + .5 * rustn)
    save(name, col, h, (1 - chip) * (1 - st * .6), rough, chip * (1 - rustn * .85), strength)
painted('hull', 2048, C(205, 201, 184), True, .42, .775)
painted('paint', 1024, C(225, 225, 222), False, .42, .73)
n = 1024  # acier brossé
b, m, t = fbm(n, 1.7), fbm(n, 1.2, 5), fbm(n, .4, 60); br = fbm(n, .5, 8, sx=.06, sy=1); sc = scratches(n, 700, 200); r = ss(.66, .8, b * .55 + m * .45); 
col = np.broadcast_to(C(176, 178, 176), (n, n, 3)) * (.7 + .25 * br + .15 * m)[..., None]; col = mix(col * (1 + .25 * sc)[..., None], C(110, 58, 28) * 1., r * (.5 + .5 * t)); col = mix(col, C(45, 42, 38), ss(.6, .95, 1 - b) * .45)
save('steel', col, br * .5 + t * .4 - sc * .6 + r * t * 2.4, 1 - r, np.clip(.26 + .2 * m + .14 * br + r * .5, 0, 1), 1 - r * .85, .4)
# tôle larmée du sol
h = np.zeros((n, n), np.float32); s = 128
for j in range(-1, 9):
    for i in range(-1, 9):
        for ox, oy, a in ((0, 0, 45), (64, 64, -45)): cv2.ellipse(h, (i * s + ox, j * s + oy), (36, 9), a, 0, 360, 1., -1, cv2.LINE_AA)
d = cv2.distanceTransform((h > .5).astype(np.uint8), cv2.DIST_L2, 5); lz = np.clip(d / 6, 0, 1); lz = lz * (2 - lz); g = np.clip(blur(h, 9) * 1.3, 0, 1); wear = ss(.3, .7, m)
r = ss(.55, .78, b * .5 + t * .2 + (1 - lz) * g * .35)
col = np.broadcast_to(C(98, 102, 102), (n, n, 3)) * (.55 + .35 * m)[..., None]; col = mix(col, C(168, 168, 162), lz * wear); col = mix(col, C(92, 50, 26) * 1., r * .75); col = mix(col, C(22, 22, 20), (g - lz).clip(0, 1) * .55)
save('floor', col, lz * 5 + t * .5 + m, 1 - r, np.clip(.62 - .32 * lz * wear + .15 * t - ss(.6, .75, b) * .4, .08, 1), (1 - r) * .85, .45)
