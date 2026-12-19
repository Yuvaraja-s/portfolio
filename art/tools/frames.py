"""A clip -> a graded WebP frame sequence for a scroll film, plus its entry in public/studio/films.json.

python -I art/tools/frames.py <clip> <name> [--frames 240] [--widths 1280,720] [--phone]

Frame k samples the clip at k * duration / frames, so scrolling through the
frames plays the clip once at an even pace. Each width gets its own folder
(out/<name>/<width>/0000.webp ...) and a poster (frame 0) at out/<name>/poster-<width>.webp.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import subprocess
from fractions import Fraction

from hf_loops import GRADE

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public/studio"
MANIFEST = OUT / "films.json"


def probe(src: pathlib.Path) -> tuple[float, Fraction, int, int]:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height,r_frame_rate:format=duration", "-of", "json", str(src)],
                         check=True, capture_output=True, text=True).stdout
    d = json.loads(out)
    s = d["streams"][0]
    return float(d["format"]["duration"]), Fraction(s["r_frame_rate"]), int(s["width"]), int(s["height"])


def encode_film(src: pathlib.Path, name: str, out_dir: pathlib.Path = OUT, frames: int = 240,
                widths=(1280, 720), quality: int = 72, grade: bool = True) -> dict:
    dur, rate, w0, h0 = probe(src)
    sizes = {}
    for w in widths:
        d = out_dir / name / str(w)
        d.mkdir(parents=True, exist_ok=True)
        for old in d.glob("*.webp"):
            old.unlink()
        vf = ",".join(([GRADE] if grade else []) + [f"fps={frames}/{dur}:start_time=0:round=up", f"scale={w}:-2:flags=lanczos"])
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src), "-vf", vf,
                        "-frames:v", str(frames), "-start_number", "0", "-c:v", "libwebp", "-quality", str(quality),
                        str(d / "%04d.webp")], check=True)
        poster = out_dir / name / f"poster-{w}.webp"
        poster.write_bytes((d / "0000.webp").read_bytes())
        sizes[w] = sum(p.stat().st_size for p in d.glob("*.webp"))
    return {"name": name, "frames": frames, "fps_src": round(float(rate), 3), "aspect": round(w0 / h0, 4),
            "widths": sorted(widths, reverse=True), "bytes": {str(k): v for k, v in sizes.items()}}


def encode_phone_crop(src: pathlib.Path, name: str, out_dir: pathlib.Path = OUT, frames: int = 240,
                      aspect: float = 9 / 16, quality: int = 80, grade: bool = True) -> dict:
    """The portrait middle of each frame at the source's full height, for phones (a tall
    screen cover-crops a 16:9 film to its middle). Stored under out/<name>/<crop width>/."""
    dur, _, _, h0 = probe(src)
    w = round(h0 * aspect) // 2 * 2
    d = out_dir / name / str(w)
    d.mkdir(parents=True, exist_ok=True)
    for old in d.glob("*.webp"):
        old.unlink()
    vf = ",".join(([GRADE] if grade else []) + [f"fps={frames}/{dur}:start_time=0:round=up", f"crop={w}:{h0}"])
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src), "-vf", vf,
                    "-frames:v", str(frames), "-start_number", "0", "-c:v", "libwebp", "-quality", str(quality),
                    str(d / "%04d.webp")], check=True)
    return {"phone": {"width": w, "aspect": round(w / h0, 4)}}


def append_manifest(entry: dict, manifest: pathlib.Path = MANIFEST) -> None:
    data = json.loads(manifest.read_text()) if manifest.exists() else {"films": []}
    films = data["films"]
    for i, f in enumerate(films):
        if f["name"] == entry["name"]:
            films[i] = {**f, **entry}
            break
    else:
        films.append(entry)
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("clip", type=pathlib.Path)
    ap.add_argument("name")
    ap.add_argument("--frames", type=int, default=240)
    ap.add_argument("--widths", default="1280,720")
    ap.add_argument("--phone", action="store_true", help="also cut the 9:16 middle for phones")
    a = ap.parse_args()
    info = encode_film(a.clip, a.name, OUT, a.frames, tuple(int(x) for x in a.widths.split(",")))
    if a.phone:
        info.update(encode_phone_crop(a.clip, a.name, OUT, a.frames))
    append_manifest(info)
    print(json.dumps(info))
