import json
import pathlib
import subprocess
import sys

import pytest

ART = pathlib.Path(__file__).resolve().parents[1]


def test_settings_record_fields():
    from render import settings_record

    rec = settings_record("ch1_rooftop", (1920, 1080), 1500, 7, ["hdri.hdr"], 812.4, "5.3.1",
                          chapter=1, samples=256, exposure=-0.9, look="AgX - Medium High Contrast",
                          grade={"lift": 0.018, "grain": 0.01, "vignette": 0.14})
    assert set(rec) == {"shot", "chapter", "engine", "samples", "resolution", "seconds", "seed",
                        "assets", "elapsed_s", "bpy", "exposure", "look", "grade"}
    assert rec["resolution"] == [1920, 1080]
    assert rec["engine"] == "CYCLES"


@pytest.mark.slow
def test_smoke_render(tmp_path):
    out = tmp_path / "s.png"
    r = subprocess.run([sys.executable, str(ART / "blender/render.py"), "smoke", str(out),
                        "--res", "160x90", "--seconds", "8"], capture_output=True, text=True, timeout=600)
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-2000:]
    from PIL import Image

    assert Image.open(out).size == (160, 90)
    json.loads((ART / "settings/smoke.json").read_text())
