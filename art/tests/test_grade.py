import numpy as np
from grade import grade


def test_lift_raises_black_floor():
    img = np.zeros((90, 160, 3), np.uint8)
    out = grade(img, lift=0.02, grain=0, vignette=0, seed=1)
    assert out.min() >= 4  # 0.02 in sRGB-ish code values after lift


def test_whites_stay_white():
    img = np.full((90, 160, 3), 255, np.uint8)
    out = grade(img, lift=0.02, grain=0, vignette=0, seed=1)
    assert out.min() == 255


def test_vignette_darkens_corners_not_centre():
    img = np.full((90, 160, 3), 128, np.uint8)
    out = grade(img, lift=0, grain=0, vignette=0.2, seed=1).astype(int)
    assert out[0, 0, 0] < out[45, 80, 0] - 10
    assert abs(out[45, 80, 0] - 128) <= 1


def test_grain_is_seeded_and_small():
    img = np.full((90, 160, 3), 60, np.uint8)
    a = grade(img, lift=0, grain=0.01, vignette=0, seed=3)
    b = grade(img, lift=0, grain=0.01, vignette=0, seed=3)
    assert (a == b).all()
    assert 0 < np.abs(a.astype(int) - 60).mean() < 4


def test_grain_never_digs_below_the_lift():
    img = np.zeros((300, 300, 3), np.uint8)
    out = grade(img, lift=0.02, grain=0.02, vignette=0, seed=5)
    assert out.min() >= 5
