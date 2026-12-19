import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "tools"))
from landmask import rasterise


def bit(mask, w, row, col):
    i = row * w + col
    return (mask[i >> 3] >> (7 - (i & 7))) & 1


def test_square_fills_its_cells():
    feat = {"geometry": {"type": "Polygon", "coordinates": [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]}}
    m = rasterise([feat], 360, 180)
    on = {(r, c) for r in range(180) for c in range(360) if bit(m, 360, r, c)}
    # lat 0..9 => rows 80..89 (row = 89 - lat), lon 0..9 => cols 180..189
    want = {(89 - lat, 180 + lon) for lat in range(10) for lon in range(10)}
    assert on == want


def test_size():
    assert len(rasterise([], 360, 180)) == 8100
