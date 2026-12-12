"""Render one key frame and record its settings.

art/.venv/bin/python art/blender/render.py <shot> <out.png> --res 1920x1080 --seconds 1500 [--seed 7] [--samples 256]
"""
from __future__ import annotations

import argparse
import importlib
import json
import pathlib
import random
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
ART = HERE.parent
sys.path.insert(0, str(HERE))


def settings_record(shot: str, res: tuple[int, int], seconds: int, seed: int, assets: list[str],
                    elapsed: float, bpy_version: str, *, chapter: int, samples: int, exposure: float,
                    look: str, grade: dict) -> dict:
    return {
        "shot": shot,
        "chapter": chapter,
        "engine": "CYCLES",
        "samples": samples,
        "resolution": [int(res[0]), int(res[1])],
        "seconds": seconds,
        "seed": seed,
        "assets": sorted(assets),
        "elapsed_s": round(elapsed, 1),
        "bpy": bpy_version,
        "exposure": exposure,
        "look": look,
        "grade": grade,
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("shot")
    ap.add_argument("out")
    ap.add_argument("--res", default="1920x1080")
    ap.add_argument("--seconds", type=int, default=1500)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--samples", type=int, default=256)
    ap.add_argument("--assets", default=str(ART / "raw/dl"))
    ap.add_argument("--blend", help="also save the .blend here")
    a = ap.parse_args(argv)
    res = tuple(int(v) for v in a.res.lower().split("x"))

    import bpy
    from lib import city

    random.seed(a.seed)
    mod = importlib.import_module(f"shots.{a.shot}")
    scene = city.reset()
    city.use_assets(a.assets)
    look = mod.SHOT.get("look", "AgX - Medium High Contrast")
    exposure = mod.SHOT.get("exposure", -0.9)
    city.setup_render(scene, res=res, seconds=a.seconds, samples=a.samples, exposure=exposure, look=look)
    scene.cycles.seed = a.seed
    tb = time.time()
    mod.build(a.assets)
    print(f"BUILT in {time.time() - tb:.0f}s, {len(bpy.data.objects)} objects", flush=True)
    out = pathlib.Path(a.out).resolve()
    linear = out.with_name(out.stem + "-ungraded.png")
    scene.render.filepath = str(linear)
    if a.blend:
        bpy.ops.wm.save_as_mainfile(filepath=str(pathlib.Path(a.blend).resolve()))
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    elapsed = time.time() - t0
    sys.path.insert(0, str(ART / "tools"))
    import numpy as np
    from PIL import Image
    from grade import DEFAULTS, grade

    g = {**DEFAULTS, **mod.SHOT.get("grade", {})}
    img = np.asarray(Image.open(linear).convert("RGB"))
    Image.fromarray(grade(img, seed=a.seed, **g)).save(out)
    rec = settings_record(a.shot, res, a.seconds, a.seed, list(city.USED), elapsed, bpy.app.version_string,
                          chapter=mod.SHOT["chapter"], samples=a.samples, exposure=exposure, look=look,
                          grade=g)
    (ART / "settings").mkdir(exist_ok=True)
    (ART / "settings" / f"{a.shot}.json").write_text(json.dumps(rec, indent=2) + "\n")
    print("RENDERED", a.out, f"{elapsed:.0f}s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
