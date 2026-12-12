import numpy as np
from check_frame import check

H, W = 90, 160
rng = np.random.default_rng(1)


def base():
    lum = rng.uniform(0.03, 0.25, (H, W))
    lum[:, : int(W * 0.4)] = rng.uniform(0.04, 0.06, (H, int(W * 0.4)))
    return to_img(lum)


def to_img(lum):
    return np.repeat((lum[..., None] * 255).round().astype(np.uint8), 3, axis=2)


def test_dark_calm_left_passes():
    assert check(base(), "left") == []


def test_bright_lamp_behind_copy_fails():
    img = base()
    img[30:42, 20:32] = 255
    assert any("calm" in m for m in check(img, "left"))


def test_crushed_blacks_fail():
    img = base()
    img.reshape(-1, 3)[rng.choice(H * W, int(H * W * 0.05), replace=False)] = 0
    assert any("black floor" in m for m in check(img, "left"))


def test_clipped_frame_fails():
    img = base()
    img[:, 100:][:3, :] = 255  # 3 rows x 60 cols = 180 px > 0.4% of 14400
    assert any("clipping" in m for m in check(img, "left"))


def test_flat_frame_fails():
    assert any("flat" in m for m in check(to_img(np.full((H, W), 0.1)), "left"))


def test_violet_fails():
    img = base()
    img.reshape(-1, 3)[rng.choice(H * W, int(H * W * 0.01), replace=False)] = (150, 60, 220)
    assert any("violet" in m for m in check(img, "left"))


def test_center_side_uses_middle():
    lum = rng.uniform(0.03, 0.25, (H, W))
    lum[:, 48:112] = 0.05
    img = to_img(lum)
    img[30:42, 0:12] = 255
    assert not any("calm" in m for m in check(img, "center"))
