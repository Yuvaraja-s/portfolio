"""Masters in art/raw/ -> public/city2/ (AVIF + WebP at 828/1280/1920, optional
MP4 + WebM loops) and the manifest src/worlds/city/city2.json, within budgets.

python -I art/tools/encode.py            # all six shots
python -I art/tools/encode.py --check    # only re-check public/city2 against the budgets
"""
from __future__ import annotations

import argparse
import ast
import json
import pathlib
import subprocess
import sys
import tempfile

ART = pathlib.Path(__file__).resolve().parents[1]
ROOT = ART.parent
OUT = ROOT / "public/city2"
MANIFEST = ROOT / "src/worlds/city/city2.json"
SHOTS = ["ch1_rooftop", "ch2_facade", "ch3_lab", "ch4_avenue", "ch5_storm", "ch6_dawn"]
WIDTHS = [828, 1280, 1920]

KEY_AVIF = 250_000
KEY_WEBP = 350_000
VIDEO_CAP = 2_500_000
# what each loop aims for, so six loops and six key frames stay under DESKTOP_TOTAL
VIDEO_TARGET = 1_600_000
DESKTOP_TOTAL = 12_000_000
PHONE_TOTAL = 2_000_000
# per-width AVIF targets, so the phone and desktop totals hold with margin
TARGET = {828: 70_000, 1280: 140_000, 1920: 235_000}
TARGET_WEBP = {828: 100_000, 1280: 200_000, 1920: 330_000}


def budget_failures(files: dict[str, int]) -> list[str]:
    out = []
    for name, size in sorted(files.items()):
        if name.endswith("-1920.avif") and size > KEY_AVIF:
            out.append(f"{name}: {size} B over the key-frame cap {KEY_AVIF}")
        if name.endswith("-1920.webp") and size > KEY_WEBP:
            out.append(f"{name}: {size} B over the WebP cap {KEY_WEBP}")
        if name.endswith((".mp4", ".webm")) and size > VIDEO_CAP:
            out.append(f"{name}: {size} B over the per-chapter video cap {VIDEO_CAP}")
    phone = sum(s for n, s in files.items() if n.endswith("-828.avif"))
    if phone > PHONE_TOTAL:
        out.append(f"phone total {phone} B over {PHONE_TOTAL}")
    desktop = sum(s for n, s in files.items() if n.endswith("-1920.avif"))
    for n in range(1, 7):
        vids = [files[f"ch{n}.{ext}"] for ext in ("mp4", "webm") if f"ch{n}.{ext}" in files]
        desktop += max(vids, default=0)
    if desktop > DESKTOP_TOTAL:
        out.append(f"desktop total {desktop} B over {DESKTOP_TOTAL}")
    return out


def missing_stills(files: dict[str, int]) -> list[str]:
    return [f"ch{n}-{w}.{ext}" for n in range(1, 7) for w in WIDTHS for ext in ("avif", "webp")
            if f"ch{n}-{w}.{ext}" not in files]


def manifest(shots: list[dict], files: dict[str, int]) -> dict:
    chapters = []
    for s in sorted(shots, key=lambda s: s["chapter"]):
        n = s["chapter"]
        chapters.append({
            "n": n,
            "focus": round(float(s["focus"]), 3),
            "copy": s["copy_side"],
            "video": f"ch{n}.mp4" in files and f"ch{n}.webm" in files,
        })
    return {"version": 1, "widths": WIDTHS, "chapters": chapters}


def shot_meta(shot: str) -> dict:
    """Read SHOT = {...} from a shot module without importing bpy."""
    src = (ART / "blender/shots" / f"{shot}.py").read_text()
    for node in ast.parse(src).body:
        if isinstance(node, ast.Assign) and any(getattr(t, "id", "") == "SHOT" for t in node.targets):
            meta = ast.literal_eval(node.value)
            return {"shot": shot, **meta}
    raise ValueError(f"{shot}: no SHOT dict")


def _ff(*args: str) -> None:
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def avif(src: pathlib.Path, dst: pathlib.Path, width: int, target: int) -> int:
    """Lowest crf (best quality) whose file fits target; binary search over 18..50."""
    lo, hi, best = 18, 50, None
    with tempfile.TemporaryDirectory() as td:
        tmp = pathlib.Path(td) / "t.avif"
        while lo <= hi:
            crf = (lo + hi) // 2
            _ff("-i", str(src), "-vf", f"scale={width}:-2:flags=lanczos", "-c:v", "libaom-av1", "-still-picture", "1",
                "-crf", str(crf), "-cpu-used", "4", "-pix_fmt", "yuv420p10le", "-frames:v", "1", str(tmp))
            size = tmp.stat().st_size
            if size <= target:
                best = (crf, tmp.read_bytes())
                hi = crf - 1
            else:
                lo = crf + 1
    if best is None:
        raise RuntimeError(f"{dst.name}: cannot fit {target} B even at crf 50")
    dst.write_bytes(best[1])
    return best[0]


def webp(src: pathlib.Path, dst: pathlib.Path, width: int, target: int) -> int:
    from PIL import Image

    im = Image.open(src).convert("RGB")
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    for q in range(90, 20, -4):
        im.save(dst, "WEBP", quality=q, method=6)
        if dst.stat().st_size <= target:
            return q
    raise RuntimeError(f"{dst.name}: cannot fit {target} B")


def fit_crf(size_at, lo: int, hi: int, target: int) -> int:
    """Lowest crf in lo..hi (best quality) whose size_at(crf) fits target; sizes fall as crf rises."""
    best = None
    while lo <= hi:
        crf = (lo + hi) // 2
        if size_at(crf) <= target:
            best, hi = crf, crf - 1
        else:
            lo = crf + 1
    if best is None:
        raise RuntimeError(f"nothing in the crf range fits {target} B")
    return best


def video(src: pathlib.Path, n: int) -> None:
    """The loop as MP4 (H.264) and WebM (VP9), each the best quality that fits VIDEO_TARGET."""
    scale = ["-vf", "scale=1280:-2:flags=lanczos", "-an", "-g", "48", "-pix_fmt", "yuv420p"]
    jobs = {
        "mp4": (["-c:v", "libx264", "-preset", "slow", "-movflags", "+faststart"], 20, 40),
        "webm": (["-c:v", "libvpx-vp9", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2"], 24, 56),
    }
    for ext, (codec, lo, hi) in jobs.items():
        dst = OUT / f"ch{n}.{ext}"

        def size_at(crf: int) -> int:
            _ff("-i", str(src), *scale, *codec, "-crf", str(crf), str(dst))
            return dst.stat().st_size

        crf = fit_crf(size_at, lo, hi, VIDEO_TARGET)
        size_at(crf)
        print(f"ch{n}.{ext}: crf {crf}, {dst.stat().st_size / 1e6:.2f} MB")


def sizes() -> dict[str, int]:
    return {p.name: p.stat().st_size for p in OUT.iterdir() if p.is_file()} if OUT.exists() else {}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    metas = [shot_meta(s) for s in SHOTS]
    if not a.check:
        OUT.mkdir(parents=True, exist_ok=True)
        for m in metas:
            n, src = m["chapter"], ART / "raw" / f"{m['shot']}.png"
            for w in WIDTHS:
                crf = avif(src, OUT / f"ch{n}-{w}.avif", w, TARGET[w])
                q = webp(src, OUT / f"ch{n}-{w}.webp", w, TARGET_WEBP[w])
                print(f"ch{n}-{w}: avif crf {crf}, webp q {q}")
            mp4 = ART / "raw" / f"{m['shot']}.mp4"
            if mp4.exists():
                video(mp4, n)
    files = sizes()
    fails = budget_failures(files) + [f"missing {m}" for m in missing_stills(files)]
    for f in fails:
        print("FAIL", f)
    if fails:
        return 1
    MANIFEST.write_text(json.dumps(manifest(metas, files), indent=2) + "\n")
    print(f"ok: {len(files)} files, {sum(files.values()) / 1e6:.2f} MB; wrote {MANIFEST.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
