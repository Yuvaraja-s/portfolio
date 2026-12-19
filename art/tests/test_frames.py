import json
import subprocess

import pytest
from PIL import Image, ImageStat

from frames import append_manifest, encode_film


@pytest.fixture(scope="module")
def clip(tmp_path_factory):
    """A 3 s test pattern at 24 fps whose brightness ramps with time, so frames can be told apart."""
    d = tmp_path_factory.mktemp("clip")
    src = d / "src.mp4"
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
                    "color=c=black:s=320x180:r=24:d=3", "-vf", "geq=lum='255*T/3':cb=128:cr=128",
                    "-pix_fmt", "yuv420p", str(src)], check=True)
    return src


def test_frame_count_and_names(clip, tmp_path):
    info = encode_film(clip, "walk", tmp_path, frames=24, widths=(320,))
    names = sorted(p.name for p in (tmp_path / "walk" / "320").iterdir())
    assert names == [f"{k:04d}.webp" for k in range(24)]
    assert (tmp_path / "walk" / "poster-320.webp").is_file()
    assert info["frames"] == 24 and info["widths"] == [320]
    assert abs(info["aspect"] - 16 / 9) < 0.01


def test_frames_evenly_spaced(clip, tmp_path):
    info = encode_film(clip, "walk", tmp_path, frames=24, widths=(320,), grade=False)
    assert info["fps_src"] == 24
    lum = lambda p: ImageStat.Stat(Image.open(p).convert("L")).mean[0]
    # frame k samples source time k * 3 / 24: compare with ffmpeg's own frame at that time
    for k in (0, 12, 23):
        ref = tmp_path / f"ref{k}.png"
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-ss", str(k * 3 / 24), "-i", str(clip),
                        "-frames:v", "1", str(ref)], check=True)
        assert abs(lum(tmp_path / "walk" / "320" / f"{k:04d}.webp") - lum(ref)) < 3


def test_manifest_upsert(tmp_path):
    m = tmp_path / "films.json"
    append_manifest({"name": "walk", "frames": 24, "aspect": 1.78, "widths": [320]}, m)
    append_manifest({"name": "passage", "frames": 10, "aspect": 1.78, "widths": [320]}, m)
    append_manifest({"name": "walk", "frames": 240, "aspect": 1.78, "widths": [720, 1280]}, m)
    films = json.loads(m.read_text())["films"]
    assert [f["name"] for f in films] == ["walk", "passage"]
    assert films[0]["frames"] == 240


def test_phone_crop_is_the_portrait_middle(clip, tmp_path):
    """Phones get a 9:16 cut from the middle of the frame, at the source's own height."""
    from frames import encode_phone_crop
    info = encode_phone_crop(clip, "walk", tmp_path, frames=24, aspect=9 / 16)
    w = round(180 * 9 / 16) // 2 * 2
    assert info == {"phone": {"width": w, "aspect": round(w / 180, 4)}}
    d = tmp_path / "walk" / str(w)
    assert len(list(d.glob("*.webp"))) == 24
    assert Image.open(d / "0000.webp").size == (w, 180)
