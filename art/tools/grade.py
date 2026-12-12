"""Photographic finishing for a rendered master: lifted blacks, a soft
vignette and fine luminance grain. Applied in sRGB code values.

python -I art/tools/grade.py in.png out.png [--lift .018 --grain .01 --vignette .14 --seed 7]
"""
from __future__ import annotations

import argparse
import sys

import numpy as np

DEFAULTS = {"lift": 0.018, "grain": 0.01, "vignette": 0.14}


def grade(img: np.ndarray, *, lift: float = 0.018, grain: float = 0.01, vignette: float = 0.14,
          seed: int = 7) -> np.ndarray:
    f = img[..., :3].astype(np.float64) / 255.0
    h, w = f.shape[:2]
    if vignette:
        yy, xx = np.mgrid[0:h, 0:w]
        r = np.hypot((xx - (w - 1) / 2) / (w / 2), (yy - (h - 1) / 2) / (h / 2)) / np.sqrt(2)
        f *= (1 - vignette * np.clip(r, 0, 1) ** 2.2)[..., None]
    if grain:
        rng = np.random.default_rng(seed)
        n = rng.normal(0, grain, (h, w))[..., None]
        # grain is strongest in the mid-tones, as with film/sensor noise
        f += n * (0.35 + 0.65 * np.sqrt(np.clip(f.mean(axis=2, keepdims=True), 0, 1)))
    f = np.clip(f, 0, 1)
    if lift:
        f = lift + f * (1 - lift)
    return (np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8)


def main(argv=None) -> int:
    from PIL import Image

    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst")
    for k, v in DEFAULTS.items():
        ap.add_argument(f"--{k}", type=float, default=v)
    ap.add_argument("--seed", type=int, default=7)
    a = ap.parse_args(argv)
    img = np.asarray(Image.open(a.src).convert("RGB"))
    Image.fromarray(grade(img, lift=a.lift, grain=a.grain, vignette=a.vignette, seed=a.seed)).save(a.dst)
    return 0


if __name__ == "__main__":
    sys.exit(main())
