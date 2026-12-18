"""Higgsfield clips (art/higgsfield/) -> graded, seamless loop masters in art/raw/
that encode.py turns into public/city2/.

For each chapter it writes art/raw/<shot>.mp4 (the loop, 1280 wide) and
art/raw/<shot>.png (the poster: the loop's first frame at the source's full size,
so the still and the video never jump). The Blender renders that used those names are kept as
<shot>-blender.png.

Each clip's last XF seconds are crossfaded into its opening XF seconds, and the
loop starts just after that, so the join is no bigger than one frame step.

python -I art/tools/hf_loops.py
"""
from __future__ import annotations

import pathlib
import subprocess
import sys

ART = pathlib.Path(__file__).resolve().parents[1]
HF = ART / "higgsfield"
RAW = ART / "raw"
XF = 0.75
CLIPS = {
    "ch1_rooftop": "ch1-rooftop.mp4",
    "ch2_facade": "ch2-street.mp4",
    "ch3_lab": "ch3-lab.mp4",
    "ch4_avenue": "ch4-multiverse.mp4",
    "ch5_storm": "ch5-storm.mp4",
    "ch6_dawn": "ch6-dawn.mp4",
}
# Chapter 4 was asked for the same first and last frame, but its end drifts (mean difference 15.6 against
# under 1 between neighbouring frames), so it is crossfaded like the rest.
SAME_ENDS: set[str] = set()
# One grade for every chapter: amber pulled towards obsidian and graphite, reds kept.
GRADE = ("colorbalance=rs=-0.03:bs=0.025:rm=-0.03:bm=0.01:rh=-0.01,"
         "eq=saturation=0.84:contrast=1.04")


def ff(*args: str) -> None:
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def duration(p: pathlib.Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=duration",
                          "-of", "csv=p=0", str(p)], capture_output=True, text=True, check=True).stdout
    return float(out.strip().splitlines()[0])


def loop_filter(shot: str, d: float) -> tuple[str, list[str]]:
    scale = f"scale=1280:-2:flags=lanczos,fps=24,{GRADE},format=yuv420p"
    if shot in SAME_ENDS:
        # drop the last frame: it is the first one again
        return f"[0:v]trim=0:{d - 1 / 24:.4f},setpts=PTS-STARTPTS,{scale}[v]", []
    body = d - XF
    return (f"[0:v]split[a][b];"
            f"[a]trim={XF}:{d:.4f},setpts=PTS-STARTPTS[A];"
            f"[b]trim=0:{XF + 0.1:.4f},setpts=PTS-STARTPTS[B];"
            f"[A][B]xfade=transition=fade:duration={XF}:offset={body - XF:.4f},trim=0:{body:.4f},{scale}[v]"), []


def main() -> int:
    RAW.mkdir(exist_ok=True)
    for shot, name in CLIPS.items():
        src = HF / name
        png = RAW / f"{shot}.png"
        keep = RAW / f"{shot}-blender.png"
        if png.exists() and not keep.exists():
            png.rename(keep)
        graph, _ = loop_filter(shot, duration(src))
        mp4 = RAW / f"{shot}.mp4"
        ff("-i", str(src), "-filter_complex", graph, "-map", "[v]", "-an", "-c:v", "libx264", "-crf", "12",
           "-preset", "slow", str(mp4))
        # the poster is the loop's first frame, taken from the source at full size (at least 1920 wide)
        start = "0" if shot in SAME_ENDS else str(XF)
        ff("-ss", start, "-i", str(src), "-frames:v", "1", "-vf", f"scale='max(1920,iw)':-2:flags=lanczos,{GRADE}", str(png))
        print(f"{shot}: {duration(mp4):.2f} s loop")
    return 0


if __name__ == "__main__":
    sys.exit(main())
