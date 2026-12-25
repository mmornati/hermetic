"""Génère les textures du moteur (couleur, normales, peinture/rugosité/métal). Toutes sont répétables.

Usage : python3 tools/textures.py engine/tex [nom ...]. Sans nom, tout est refait."""
import numpy as np, cv2, sys, os
out = sys.argv[1] if len(sys.argv) > 1 else 'tex'; os.makedirs(out, exist_ok=True)
only = sys.argv[2:]; rng = np.random.default_rng(7)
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
    if only and name not in only: return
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

# Matières des épisodes suivants. Chacune a sa propre graine, pour ne pas changer les autres.
def wood(name, seed, base, dark, planks, varnish):
    """Planches : fil du bois étiré, nœuds, joints. varnish : 0 bois sec, 1 vernis brillant."""
    global rng; rng = np.random.default_rng(seed); n = 1024; grain, fine, big = fbm(n, 1.1, 3, sx=1, sy=.06), fbm(n, .55, 20, sx=1, sy=.05), fbm(n, 1.7, 1, sx=1, sy=.3)
    y = np.arange(n)[:, None] * np.ones((1, n)); r = n // planks; j = (y // r).astype(int); shift = rng.integers(0, n, planks); tone = rng.random(planks).astype(np.float32)
    x = np.arange(n)[None] * np.ones((n, 1)); xs = ((x + shift[j]) % n).astype(int); yi = y.astype(int); grain, fine, big = grain[yi, xs], fine[yi, xs], big[yi, xs]
    ring = .5 + .5 * np.sin((big * 26 + grain * 5) * 2.2); joint = np.minimum(y % r, r - 1 - y % r); end = np.minimum(xs, n - xs); gap = np.clip(1 - np.minimum(joint, end) / 2.6, 0, 1)
    col = mix(np.broadcast_to(C(*base), (n, n, 3)), C(*dark), np.clip(.55 * ring * (.4 + .6 * grain) + .35 * fine + .3 * tone[j] - .12, 0, 1)); col = col * (.86 + .24 * big)[..., None]; col = mix(col, C(12, 8, 6), gap * .92)
    sc = scratches(n, 160, 160) * (1 - .6 * varnish); col = col * (1 + .22 * sc)[..., None]
    save(name, col, grain * (2.2 - varnish) + fine * 1.4 - gap * 6 - sc * .4, 1 - gap, np.clip(.62 - .38 * varnish + .16 * fine + .12 * ring - .05 * big + gap * .3, .06, 1), np.zeros((n, n), np.float32), .5)
wood('oak', 21, (150, 104, 62), (74, 44, 24), 8, .35)
wood('walnut', 22, (104, 58, 34), (38, 18, 10), 4, .9)
wood('barn', 23, (128, 118, 104), (54, 46, 40), 8, 0)

def stone(name, seed, base, rows, soft):
    """Pierres taillées en assises décalées, avec éclats et salissures."""
    global rng; rng = np.random.default_rng(seed); n = 1024; big, mid, fine, tiny = fbm(n, 1.8), fbm(n, 1.2, 5), fbm(n, .8, 24), fbm(n, .3, 90); r = n // rows
    y = np.arange(n)[:, None] * np.ones((1, n)); x = np.arange(n)[None] * np.ones((n, 1)); wob = (mid - .5) * 14; j = (((y + wob) % n) // r).astype(int); w = n // (rows // 2)
    bx = (x + wob + (j % 2) * w / 2) % n; i = (bx // w).astype(int); d = np.minimum(np.minimum((y + wob) % r, r - (y + wob) % r), np.minimum(bx % w, w - bx % w)); tone = rng.random((rows + 1, rows + 1)).astype(np.float32)[j % (rows + 1), i % (rows + 1)]
    gap = 1 - ss(2, 11, d + (fine - .5) * 9); chip = ss(.7, .8, mid * .6 + fine * .4); col = np.broadcast_to(C(*base), (n, n, 3)) * (.62 + .3 * tone + .28 * mid + .12 * tiny)[..., None]
    col = mix(col, C(*base) * .42, np.clip(gap * .9 + ss(.55, .95, big) * .45, 0, 1)); col = mix(col, C(*base) * 1.16, chip * .3)
    save(name, col, ss(0, 26 * soft, d) * 9 + mid * 3.5 + fine * 2 - chip * 1.6, 1 - gap, np.clip(.78 + .16 * fine - .1 * chip, 0, 1), np.zeros((n, n), np.float32), .55)
stone('stone', 31, (132, 126, 118), 8, 1)

def soil():
    global rng; rng = np.random.default_rng(41); n = 512; big, mid, fine = fbm(n, 1.4, 2), fbm(n, .9, 10), fbm(n, .35, 40); h = np.zeros((n, n), np.float32)
    for _ in range(900): cv2.circle(h, tuple(int(v) for v in rng.integers(0, n, 2)), int(rng.integers(2, 9)), float(rng.random()), -1, cv2.LINE_AA)
    h = blur(h, 1.2); col = np.broadcast_to(C(74, 52, 36), (n, n, 3)) * (.4 + .4 * mid + .35 * h + .2 * fine)[..., None]; col = mix(col, C(70, 92, 40), ss(.6, .85, big) * .55)
    save('soil', col, h * 7 + mid * 6 + fine * 2, np.ones((n, n), np.float32), np.full((n, n), .95, np.float32), np.zeros((n, n), np.float32), .7)
soil()

def cloth():
    """Velours : poil fin, zones couchées."""
    global rng; rng = np.random.default_rng(51); n = 512; big, mid, fine = fbm(n, 1.6, 2), fbm(n, 1.1, 6), fbm(n, .2, 80); u = np.arange(n); weave = (.5 + .5 * np.sin(u * 2 * np.pi / 4))[None] * (.5 + .5 * np.sin(u * 2 * np.pi / 4))[:, None]
    col = np.broadcast_to(C(214, 210, 206), (n, n, 3)) * (.62 + .3 * mid + .18 * fine + .1 * weave)[..., None]
    save('velvet', col, weave * .8 + fine * 1.2 + mid * 2, np.ones((n, n), np.float32), np.clip(.8 + .2 * big, 0, 1).astype(np.float32), np.zeros((n, n), np.float32), .5)
cloth()
