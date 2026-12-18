import numpy as np
import pytest
from PIL import Image, ImageDraw

from grains import build, estimate_matte


@pytest.fixture()
def portrait(tmp_path):
    """200x250: a pale wall, a dark head and a mid-grey body — a flat-backdrop portrait."""
    im = Image.new("RGB", (200, 250), (232, 226, 170))
    d = ImageDraw.Draw(im)
    d.ellipse((70, 40, 130, 110), fill=(40, 30, 28))      # dark head
    d.rectangle((40, 120, 160, 250), fill=(150, 60, 80))   # mid body
    p = tmp_path / "p.jpg"
    im.save(p, quality=95)
    return p


def read(path):
    a = np.frombuffer(path.read_bytes(), dtype="<f4")
    return a.reshape(-1, 4)


def test_exact_count_within_bounds(portrait, tmp_path):
    out = tmp_path / "g.bin"
    build(portrait, out, count=5000, seed=1)
    g = read(out)
    assert g.shape == (5000, 4)
    assert np.all(np.abs(g[:, 0]) <= 1) and np.all(np.abs(g[:, 1]) <= 1)
    assert np.all(np.abs(g[:, 2]) <= 0.15)
    assert np.all((g[:, 3] >= 0) & (g[:, 3] <= 1))


def test_grains_sit_on_the_subject_and_darker_is_lower_tone(portrait, tmp_path):
    out = tmp_path / "g.bin"
    build(portrait, out, count=5000, seed=1)
    g = read(out)
    # image y=75 is the head centre; grain y runs -1 (bottom) .. 1 (top) over the image height
    head = g[(np.abs(g[:, 1] - (1 - 2 * 75 / 250)) < 0.08) & (np.abs(g[:, 0]) < 0.12)]
    body = g[g[:, 1] < (1 - 2 * 180 / 250)]
    assert len(head) > 20 and len(body) > 200
    assert head[:, 3].mean() < body[:, 3].mean()
    # nothing on the wall: the top-left corner region holds no grains
    assert not np.any((g[:, 1] > 0.8) & (g[:, 0] < -0.5))


def test_matte_and_cut_files(portrait, tmp_path):
    m = estimate_matte(Image.open(portrait))
    assert m.shape == (250, 200)
    assert m[75, 100] > 0.9 and m[200, 100] > 0.9 and m[10, 10] < 0.1
    build(portrait, tmp_path / "g.bin", count=100, matte_out=tmp_path / "matte.png", cut_out=tmp_path / "cut.webp")
    assert Image.open(tmp_path / "matte.png").mode == "LA"
    assert Image.open(tmp_path / "cut.webp").mode == "RGBA"
