"""Composition gate for a rendered key frame.

python -I art/tools/check_frame.py frame.png --copy-side left   (exit 1 on failures)
"""
from __future__ import annotations

import argparse
import sys
from typing import Literal

import numpy as np

Side = Literal["left", "right", "center"]


def _lum(img: np.ndarray) -> np.ndarray:
    f = img[..., :3].astype(np.float64) / 255.0
    return f[..., 0] * 0.2126 + f[..., 1] * 0.7152 + f[..., 2] * 0.0722


def _calm(lum: np.ndarray, side: Side) -> np.ndarray:
    w = lum.shape[1]
    span = int(round(w * 0.4))
    if side == "left":
        return lum[:, :span]
    if side == "right":
        return lum[:, w - span :]
    start = (w - span) // 2
    return lum[:, start : start + span]


def _violet_share(img: np.ndarray) -> float:
    f = img[..., :3].astype(np.float64) / 255.0
    mx, mn = f.max(axis=2), f.min(axis=2)
    d = mx - mn
    s = np.where(mx > 0, d / np.where(mx > 0, mx, 1), 0)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    safe = np.where(d > 0, d, 1)
    h = np.where(
        mx == r, ((g - b) / safe) % 6, np.where(mx == g, (b - r) / safe + 2, (r - g) / safe + 4)
    ) * 60
    violet = (d > 0) & (s > 0.35) & (h >= 255) & (h <= 300)
    return float(violet.mean())


def check(img: np.ndarray, copy_side: Side) -> list[str]:
    lum = _lum(img)
    out: list[str] = []
    calm = _calm(lum, copy_side)
    mean, p99 = float(calm.mean()), float(np.percentile(calm, 99))
    if mean > 0.16 or p99 > 0.55:
        out.append(f"calm region ({copy_side}) too bright: mean {mean:.3f} (≤0.16), p99 {p99:.3f} (≤0.55)")
    p1 = float(np.percentile(lum, 1))
    if p1 < 0.015:
        out.append(f"black floor crushed: p1 {p1:.4f} (≥0.015)")
    clip = float((img[..., :3] == 255).any(axis=2).mean())
    if clip > 0.004:
        out.append(f"clipping: {clip*100:.2f}% of pixels (≤0.4%)")
    sd = float(lum.std())
    if sd < 0.05:
        out.append(f"flat frame: luminance sd {sd:.3f} (≥0.05)")
    v = _violet_share(img)
    if v > 0.002:
        out.append(f"violet: {v*100:.2f}% of pixels (≤0.2%)")
    return out


def main(argv: list[str] | None = None) -> int:
    from PIL import Image

    ap = argparse.ArgumentParser()
    ap.add_argument("png")
    ap.add_argument("--copy-side", choices=["left", "right", "center"], required=True)
    a = ap.parse_args(argv)
    img = np.asarray(Image.open(a.png).convert("RGB"))
    fails = check(img, a.copy_side)
    for m in fails:
        print("FAIL", m)
    if not fails:
        print("ok", a.png)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
