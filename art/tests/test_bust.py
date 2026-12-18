import os, sys
import numpy as np
import trimesh

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))
from bust import prepare, HEIGHT, BOTTOM  # noqa: E402


def test_prepare_fits_the_stand_in_frame_and_adds_cylindrical_uvs():
    box = trimesh.creation.box(extents=(0.7, 0.8, 0.5))
    box.apply_translation((0.3, 0.4, -0.1))
    box = box.subdivide().subdivide()
    m = prepare(box, faces=40)
    lo, hi = m.bounds
    assert np.isclose(lo[1], BOTTOM) and np.isclose(hi[1] - lo[1], HEIGHT)
    assert np.isclose((lo[0] + hi[0]) / 2, 0, atol=1e-6) and np.isclose((lo[2] + hi[2]) / 2, 0, atol=1e-6)
    uv = m.visual.uv
    assert uv.shape == (len(m.vertices), 2) and uv.min() >= 0 and uv.max() <= 1
    assert len(m.faces) <= 40


def test_export_carries_normals(tmp_path):
    import json, struct
    from bust import export
    box = trimesh.creation.box(extents=(0.7, 0.8, 0.5)).subdivide()
    out = tmp_path / "b.glb"
    export(prepare(box, faces=40), out)
    b = out.read_bytes()
    n = struct.unpack("<I", b[12:16])[0]
    attrs = json.loads(b[20:20 + n])["meshes"][0]["primitives"][0]["attributes"]
    assert {"POSITION", "NORMAL", "TEXCOORD_0"} <= set(attrs)
