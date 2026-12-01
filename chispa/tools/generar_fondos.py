"""Genera los fondos originales de las tarjetas de Chispa (sin fotos ni recursos de terceros).

Uso (requiere Pillow y NumPy):
    python tools/generar_fondos.py --desde 41 --hasta 120

Cada fondo usa su número como semilla, así que volver a ejecutar el script produce
exactamente las mismas imágenes. Los fondos 1–40 se hicieron con una versión anterior
de este generador; no los regeneres para no cambiar su apariencia.
"""

import argparse
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 540, 960  # se trabaja a media resolución y se escala al final (bordes más suaves)
OUT_W, OUT_H = 1080, 1920
OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "bg"


def hex_rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


# (arriba, abajo, acento) — tonos oscuros y apagados para que el texto crema se lea encima
PALETTES = [
    ("#1E1638", "#4B3B8C", "#B79CFF"),  # violeta noche
    ("#2A1608", "#A8621E", "#FFB45A"),  # ámbar
    ("#071E2E", "#1F5F7A", "#7FD3E8"),  # océano
    ("#0C1F17", "#2F6B4F", "#9BE3B5"),  # bosque
    ("#2A0F2A", "#B8456E", "#FFB38A"),  # rosa atardecer
    ("#2B2116", "#8C6E4E", "#F0C98A"),  # arena
    ("#2C2440", "#8E7AB5", "#F3D3E8"),  # lavanda
    ("#08201E", "#1F8A74", "#B5F2D6"),  # jade
    ("#2E1418", "#C2564A", "#FFC18A"),  # coral
    ("#0B0F24", "#2B3A7A", "#8FA8FF"),  # medianoche
    ("#24101A", "#7A2C4E", "#F29BB0"),  # vino
    ("#1A1F18", "#6E7F62", "#DDE8C8"),  # salvia
    ("#2D1C1A", "#C98A6A", "#FFE0B8"),  # durazno
    ("#062428", "#1E7A82", "#9BF1F0"),  # turquesa
    ("#1E1026", "#6B3A8A", "#E3B8FF"),  # ciruela
    ("#1C1A1E", "#5A5560", "#F2A33A"),  # grafito cálido
]

# ---------- utilidades ----------

def gradient(top, bottom, curve=1.0):
    t = np.linspace(0, 1, H, dtype=np.float32)[:, None, None] ** curve
    return np.broadcast_to(top * (1 - t) + bottom * t, (H, W, 3)).copy()


def noise2d(rng, scale, octaves=4):
    """Ruido suave (fbm) en [0, 1] a partir de rejillas aleatorias escaladas."""
    acc = np.zeros((H, W), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        cells = max(2, int(scale * 2**o))
        grid = rng.random((cells, max(2, int(cells * W / H)))).astype(np.float32)
        img = Image.fromarray((grid * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        acc += amp * np.asarray(img, np.float32) / 255
        total += amp
        amp *= 0.5
    acc /= total
    return (acc - acc.min()) / (acc.max() - acc.min() + 1e-6)


def noise1d(rng, n, freqs=((3, 1.0), (7, 0.5), (17, 0.25), (41, 0.12))):
    x = np.linspace(0, 1, n)
    out = np.zeros(n)
    for f, a in freqs:
        pts = rng.random(f + 1)
        out += a * np.interp(x, np.linspace(0, 1, f + 1), pts)
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


def glow(img, cx, cy, radius, color, strength=1.0):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d2 = ((xx - cx) ** 2 + (yy - cy) ** 2) / (radius**2)
    g = np.exp(-d2)[..., None] * strength
    return img + g * (color - img * 0.3)


def fill_below(img, profile, color, soft=1.5):
    """Rellena con `color` todo lo que está debajo de la línea `profile` (una y por columna)."""
    mask = Image.new("L", (W, H), 0)
    pts = [(x, float(profile[x])) for x in range(W)] + [(W, H), (0, H)]
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(soft)), np.float32)[..., None] / 255
    return img * (1 - m) + color * m


def mix(a, b, t):
    return a * (1 - t) + b * t


def blur(img, r):
    pil = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    return np.asarray(pil.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


# ---------- motivos ----------

def m_clouds(rng, top, bottom, acc):
    img = gradient(top, bottom)
    n = noise2d(rng, rng.uniform(2, 4), 5)
    img = mix(img, mix(top, acc, 0.35) * np.ones_like(img), (n ** 2.2)[..., None] * 0.7)
    return blur(img, 6)


def m_mountains(rng, top, bottom, acc):
    img = gradient(top, mix(bottom, acc, 0.25), 1.3)
    img = glow(img, W * rng.uniform(0.3, 0.7), H * 0.32, W * 0.55, acc, 0.45)
    layers = 4
    for i in range(layers):
        t = i / (layers - 1)
        base = H * (0.42 + 0.13 * i)
        amp = H * (0.16 - 0.025 * i)
        prof = base - amp * noise1d(rng, W, ((2, 1.0), (5, 0.6), (13, 0.3), (37, 0.15)))
        color = mix(mix(bottom, acc, 0.15), top * 0.35, t ** 0.8)
        img = fill_below(img, prof, color)
    return img


def m_sunset_sea(rng, top, bottom, acc):
    horizon = H * rng.uniform(0.56, 0.66)
    img = gradient(top, mix(bottom, acc, 0.5), 1.6)
    img = glow(img, W / 2, horizon, W * 0.45, acc, 0.9)
    sea_top, sea_bottom = mix(bottom, top, 0.55), top * 0.6
    y = np.arange(H)[:, None, None]
    t = np.clip((y - horizon) / (H - horizon), 0, 1)
    sea = mix(sea_top, sea_bottom, t)
    img = np.where(y >= horizon, sea, img)
    # destellos del sol sobre el agua
    sparkle = np.zeros((H, W), np.float32)
    for _ in range(900):
        sy = rng.uniform(horizon + 4, H)
        spread = W * (0.05 + 0.25 * (sy - horizon) / (H - horizon))
        sx = W / 2 + rng.normal(0, spread)
        if 0 <= sx < W:
            sparkle[int(sy), int(sx)] = rng.uniform(0.3, 1.0) * (1 - (sy - horizon) / (H - horizon)) ** 1.5
    sp = np.asarray(Image.fromarray((sparkle * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
    return img + sp[..., None] * acc * 2.2


def m_ring(rng, top, bottom, acc):
    img = gradient(top, bottom)
    cx, cy, r = W * rng.uniform(0.3, 0.7), H * rng.uniform(0.3, 0.6), W * rng.uniform(0.18, 0.3)
    img = glow(img, cx, cy, r * 1.6, acc, 0.18)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.abs(np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) - r)
    ring = np.exp(-(d / 3.5) ** 2) + 0.35 * np.exp(-(d / 14) ** 2)
    return img + ring[..., None] * (acc - img) * 0.75


def m_aurora(rng, top, bottom, acc):
    img = gradient(top * 0.8, mix(top, bottom, 0.6))
    xs = np.arange(W)
    phase, freq = rng.uniform(0, 6.28), rng.uniform(1.2, 2.4)
    center = H * 0.33 + H * 0.08 * np.sin(xs / W * math.pi * freq + phase)
    yy = np.arange(H)[:, None]
    width = H * (0.09 + 0.05 * noise1d(rng, W, ((3, 1.0), (7, 0.5))))
    band = np.exp(-((yy - center[None, :]) / width[None, :]) ** 2)
    curtain = np.clip((center[None, :] - yy) / (H * 0.3) + 1, 0, 1) * (yy < center[None, :])
    n = noise2d(rng, 5, 4)
    a = (band * 0.55 + curtain * 0.4 * n) * (0.35 + 0.65 * n)
    img = img + blur(a[..., None] * np.ones(3) * acc, 18) * 0.8
    stars = (rng.random((H, W)) > 0.9985).astype(np.float32) * rng.random((H, W))
    return img + stars[..., None] * 0.6


def m_hills(rng, top, bottom, acc):
    img = gradient(mix(top, acc, 0.15), bottom, 0.9)
    img = glow(img, W * rng.uniform(0.2, 0.8), H * 0.3, W * 0.5, acc, 0.35)
    for i in range(4):
        t = i / 3
        xs = np.arange(W) / W
        prof = H * (0.5 + 0.12 * i) + H * 0.045 * np.sin(xs * math.pi * rng.uniform(1.2, 2.6) + rng.uniform(0, 6.28))
        img = fill_below(img, prof, mix(mix(bottom, acc, 0.12), top * 0.4, t), soft=1.0)
    return img


def m_bokeh(rng, top, bottom, acc):
    img = gradient(top, bottom)
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    c = tuple(int(v * 255) for v in acc)
    for _ in range(int(rng.integers(18, 34))):
        r = rng.uniform(8, 46)
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        d.ellipse((x - r, y - r, x + r, y + r), fill=c + (int(rng.uniform(25, 75)),))
    layer = layer.filter(ImageFilter.GaussianBlur(2.5))
    la = np.asarray(layer, np.float32) / 255
    return img * (1 - la[..., 3:]) + la[..., :3] * la[..., 3:]


def m_waves(rng, top, bottom, acc):
    img = gradient(top, mix(bottom, acc, 0.4), 1.2)
    img = glow(img, W / 2, H * 0.38, W * 0.7, acc, 0.4)
    n = int(rng.integers(5, 8))
    for i in range(n):
        t = i / (n - 1)
        xs = np.arange(W) / W
        prof = H * (0.42 + 0.085 * i) + H * 0.012 * np.sin(xs * math.pi * rng.uniform(3, 6) + rng.uniform(0, 6.28))
        img = fill_below(img, prof, mix(mix(bottom, acc, 0.1), top * 0.45, t), soft=0.8)
    return img


def m_glow(rng, top, bottom, acc):
    img = gradient(top, bottom)
    for _ in range(int(rng.integers(2, 4))):
        img = glow(img, rng.uniform(0, W), rng.uniform(0, H), W * rng.uniform(0.35, 0.7), mix(acc, bottom, rng.uniform(0, 0.5)), 0.35)
    return blur(img, 10)


def m_stars_moon(rng, top, bottom, acc):
    img = gradient(top * 0.7, mix(top, bottom, 0.7), 1.2)
    stars = rng.random((H, W))
    s = (stars > 0.9975).astype(np.float32) * rng.uniform(0.4, 1, (H, W))
    s = np.asarray(Image.fromarray((s * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255
    img = img + s[..., None] * 1.4
    cx, cy, r = W * rng.uniform(0.25, 0.75), H * rng.uniform(0.15, 0.3), W * rng.uniform(0.07, 0.1)
    img = glow(img, cx, cy, r * 3.5, acc, 0.3)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    moon = np.clip(r - np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2), 0, 1.5) / 1.5
    off = r * rng.uniform(0.35, 0.6)  # luna creciente
    shadow = np.clip(r * 0.95 - np.sqrt((xx - cx - off) ** 2 + (yy - cy + off * 0.3) ** 2), 0, 1.5) / 1.5
    lit = np.clip(moon - shadow, 0, 1)[..., None]
    img = img * (1 - lit) + mix(acc, np.ones(3), 0.6) * lit
    prof = H * 0.86 - H * 0.05 * noise1d(rng, W, ((2, 1.0), (6, 0.4)))
    return fill_below(img, prof, top * 0.3)


def m_forest(rng, top, bottom, acc):
    img = gradient(top, mix(bottom, acc, 0.3), 1.1)
    img = glow(img, W * rng.uniform(0.3, 0.7), H * 0.42, W * 0.6, acc, 0.5)
    for i in range(3):
        t = i / 2
        color = mix(mix(bottom, acc, 0.1), top * 0.3, t ** 0.7)
        mask = Image.new("L", (W, H), 0)
        d = ImageDraw.Draw(mask)
        base = H * (0.62 + 0.11 * i)
        d.rectangle((0, base, W, H), fill=255)
        x = rng.uniform(-20, 0)
        while x < W + 20:
            h = H * rng.uniform(0.08, 0.15) * (1 + 0.3 * i)
            w = h * rng.uniform(0.42, 0.55)
            # pino en tres pisos
            for k in range(3):
                top_y = base - h + k * h * 0.22
                half = w / 2 * (0.55 + 0.25 * k)
                d.polygon([(x, top_y), (x - half, top_y + h * 0.45), (x + half, top_y + h * 0.45)], fill=255)
            d.rectangle((x - w * 0.06, base - h * 0.2, x + w * 0.06, base + 2), fill=255)
            x += w * rng.uniform(0.7, 1.15)
        m = np.asarray(mask.filter(ImageFilter.GaussianBlur(0.8)), np.float32)[..., None] / 255
        img = img * (1 - m) + color * m
    return img


def m_lake(rng, top, bottom, acc):
    horizon = H * rng.uniform(0.55, 0.62)
    img = gradient(top, mix(bottom, acc, 0.35), 1.3)
    img = glow(img, W * rng.uniform(0.3, 0.7), horizon * 0.7, W * 0.5, acc, 0.45)
    for i in range(2):
        base = horizon - H * 0.02 * (1 - i)
        prof = base - H * (0.18 - 0.07 * i) * noise1d(rng, W, ((2, 1.0), (5, 0.6), (13, 0.3), (31, 0.12)))
        img = fill_below(img, prof, mix(mix(bottom, acc, 0.1), top * 0.4, i * 0.8))
    h = int(horizon)
    sky = img[:h]
    refl = sky[::-1][: H - h]
    refl = blur(refl * 0.6 + top * 0.25, 3) if refl.shape[0] == H - h else refl
    out = img.copy()
    out[h : h + refl.shape[0]] = refl
    # líneas de brillo en el agua
    for _ in range(14):
        y = int(rng.uniform(h + 6, H - 6))
        x0, x1 = sorted(rng.uniform(0, W, 2))
        out[y : y + 1, int(x0) : int(x1)] += acc * 0.12
    return out


def m_rays(rng, top, bottom, acc):
    img = gradient(top, bottom, 1.2)
    sx, sy = W * rng.choice([-0.1, 1.1]), -H * 0.05
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    ang = np.arctan2(yy - sy, xx - sx)
    dist = np.sqrt((xx - sx) ** 2 + (yy - sy) ** 2)
    k = rng.uniform(14, 22)
    rays = (0.5 + 0.5 * np.sin(ang * k + rng.uniform(0, 6.28))) ** 6
    rays *= np.exp(-dist / (H * 0.9))
    img = img + blur(rays[..., None] * acc, 4) * 0.55
    return glow(img, sx, sy, W * 0.6, acc, 0.35)


def m_dunes(rng, top, bottom, acc):
    img = gradient(top, mix(bottom, acc, 0.45), 1.4)
    sun_x, sun_y, r = W * rng.uniform(0.3, 0.7), H * rng.uniform(0.32, 0.44), W * rng.uniform(0.1, 0.16)
    img = glow(img, sun_x, sun_y, r * 3, acc, 0.5)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    sun = np.clip(r - np.sqrt((xx - sun_x) ** 2 + (yy - sun_y) ** 2), 0, 2) / 2
    img = mix(img, mix(acc, np.ones(3), 0.25) * np.ones_like(img), sun[..., None] * 0.85)
    for i in range(3):
        t = i / 2
        xs = np.arange(W) / W
        prof = H * (0.55 + 0.13 * i) - H * 0.07 * np.sin(xs * math.pi * rng.uniform(0.8, 1.6) + rng.uniform(0, 6.28)) ** 2
        img = fill_below(img, prof, mix(mix(bottom, acc, 0.25), top * 0.45, t), soft=1.2)
    return img


MOTIFS = [
    m_stars_moon, m_forest, m_lake, m_rays, m_dunes,  # nuevos
    m_mountains, m_sunset_sea, m_aurora, m_hills, m_waves,
    m_clouds, m_bokeh, m_ring, m_glow,
]


def vignette(img):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H / 2) / H) ** 2)
    return img * (1 - 0.35 * np.clip(d - 0.2, 0, 1))[..., None]


def legible(img):
    """Limita el brillo de la zona central (donde va el texto) para que la frase se lea."""
    lum = img @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    center = lum[int(H * 0.25) : int(H * 0.75), int(W * 0.1) : int(W * 0.9)].mean()
    target = 0.36
    return img * (target / center) if center > target else img


def make(n):
    rng = np.random.default_rng(n)
    motif = MOTIFS[(n - 41) % len(MOTIFS)]
    top, bottom, acc = (hex_rgb(c) for c in PALETTES[(n * 7) % len(PALETTES)])
    img = legible(vignette(motif(rng, top, bottom, acc)))
    pil = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((OUT_W, OUT_H), Image.LANCZOS)
    return pil, motif.__name__[2:]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--desde", type=int, default=41)
    ap.add_argument("--hasta", type=int, default=120)
    ap.add_argument("--salida", type=Path, default=OUT_DIR)
    args = ap.parse_args()
    args.salida.mkdir(parents=True, exist_ok=True)
    for n in range(args.desde, args.hasta + 1):
        img, name = make(n)
        path = args.salida / f"bg{n:03d}.webp"
        img.save(path, "WEBP", quality=82, method=6)
        print(f"{path.name}  {name}")


if __name__ == "__main__":
    main()
