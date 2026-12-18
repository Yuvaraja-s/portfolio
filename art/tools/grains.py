"""A portrait photo -> the home page's grain portrait.

python -I art/tools/grains.py <photo> [--count 150000]

Writes public/studio/portrait.bin (little-endian Float32 x, y, z, tone per
grain: x, y in [-1, 1] over the photo's height, y up; z = relief from
luminance, |z| <= 0.15; tone 0..1), the subject's matte as an alpha PNG (the
wordmark's cut-out) and the cut-out photo for the poster fallback.

The matte is estimated for a flat backdrop (a plain wall): pixels the colour
of the border, connected to it, are background. Pass a better matte later
(e.g. from a generated portrait) with --matte.
"""
from __future__ import annotations

import argparse
import pathlib

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public/studio"


def _flood(seed: np.ndarray, allowed: np.ndarray) -> np.ndarray:
    """Grow `seed` through `allowed` (4-connected) until it stops."""
    reach = seed & allowed
    while True:
        g = reach.copy()
        g[1:] |= reach[:-1]
        g[:-1] |= reach[1:]
        g[:, 1:] |= reach[:, :-1]
        g[:, :-1] |= reach[:, 1:]
        g &= allowed
        if (g == reach).all():
            return reach
        reach = g


def estimate_matte(img: Image.Image, work: int = 360) -> np.ndarray:
    """Subject matte 0..1 (H x W) for a portrait against a flat backdrop."""
    w0, h0 = img.size
    s = min(1.0, work / max(w0, h0))
    small = img.convert("RGB").resize((max(1, round(w0 * s)), max(1, round(h0 * s))), Image.BILINEAR)
    a = np.asarray(small, dtype=np.float32)
    h, w = a.shape[:2]
    border = np.concatenate([a[0], a[: int(h * 0.6), 0], a[: int(h * 0.6), -1]])
    bg = np.median(border, axis=0)
    chroma = a / (a.sum(axis=2, keepdims=True) + 1e-3)
    bgc = bg / (bg.sum() + 1e-3)
    d = np.linalg.norm(chroma - bgc, axis=2)
    lum = a.mean(axis=2)
    # The wall is yellow to white (green close to red); skin, hair and clothes are redder or darker.
    gr = a[..., 1] / (a[..., 0] + 1e-3)
    bg_gr = bg[1] / (bg[0] + 1e-3)
    cand = ((d < 0.035) | (gr > bg_gr - 0.06)) & (lum > 0.45 * bg.mean())
    seed = np.zeros_like(cand)
    seed[0, :] = seed[:, 0] = seed[:, -1] = True
    back = _flood(seed, cand)
    m = Image.fromarray(((~back) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    return np.asarray(m.resize((w0, h0), Image.BILINEAR), dtype=np.float32) / 255.0


def build(photo: pathlib.Path, out: pathlib.Path, count: int = 150_000, seed: int = 7,
          matte_out: pathlib.Path | None = None, cut_out: pathlib.Path | None = None,
          matte: np.ndarray | None = None) -> dict:
    img = Image.open(photo).convert("RGB")
    W, H = img.size
    m = estimate_matte(img) if matte is None else matte
    a = np.asarray(img, dtype=np.float32) / 255.0
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    inside = m > 0.5
    lo, hi = np.percentile(lum[inside], [2, 98]) if inside.any() else (0.0, 1.0)
    tone = np.clip((lum - lo) / max(hi - lo, 1e-3), 0, 1)

    rng = np.random.default_rng(seed)
    p = np.where(inside, m, 0).ravel().astype(np.float64)
    p /= p.sum()
    idx = rng.choice(p.size, size=count, p=p)
    v, u = np.divmod(idx, W)
    uj = u + rng.random(count)
    vj = v + rng.random(count)
    t = tone.ravel()[idx]
    g = np.empty((count, 4), dtype="<f4")
    g[:, 0] = (uj / W - 0.5) * 2 * (W / H)
    g[:, 1] = 1 - 2 * vj / H
    g[:, 2] = (t - 0.5) * 0.3
    g[:, 3] = t
    g[:, :2] = np.clip(g[:, :2], -1, 1)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(g.tobytes())

    alpha = Image.fromarray((m * 255).astype(np.uint8))
    if matte_out:
        mh = min(H, 512)
        a_small = alpha.resize((round(W * mh / H), mh), Image.LANCZOS)
        Image.merge("LA", (Image.new("L", a_small.size, 255), a_small)).save(matte_out, optimize=True)
    if cut_out:
        ch = min(H, 1000)
        graded = ImageEnhance.Color(img).enhance(0.84)
        cut = graded.convert("RGBA")
        cut.putalpha(alpha)
        cut.resize((round(W * ch / H), ch), Image.LANCZOS).save(cut_out, quality=82)
    return {"count": count, "aspect": round(W / H, 4), "bytes": out.stat().st_size}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("photo", type=pathlib.Path)
    ap.add_argument("--count", type=int, default=150_000)
    ap.add_argument("--matte", type=pathlib.Path, help="the subject's matte: a PNG whose alpha (or grey) is 1 on the subject")
    a = ap.parse_args()
    m = None
    if a.matte:
        mi = Image.open(a.matte)
        m = np.asarray((mi.getchannel("A") if "A" in mi.getbands() else mi.convert("L")), dtype=np.float32) / 255.0
    print(build(a.photo, OUT / "portrait.bin", a.count, matte_out=OUT / "portrait-matte.png", cut_out=OUT / "portrait-cut.webp", matte=m))
