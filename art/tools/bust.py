"""Higgsfield bust (Hunyuan 3D GLB) -> public/studio/bust.glb for the site.

Decimates to <= 60k faces, fits the stand-in's frame (height 2.68, bottom at
y = -1.5, centred on x/z: Bust.tsx positions it unchanged), and adds
cylindrical UVs so the lime vein map wraps the head.

    python3 art/tools/bust.py art/higgsfield/studio/6c-bust.glb public/studio/bust.glb
"""
import sys

import numpy as np
import trimesh

HEIGHT = 2.68
BOTTOM = -1.5
FACES = 60000


def prepare(mesh: trimesh.Trimesh, faces: int = FACES) -> trimesh.Trimesh:
    if len(mesh.faces) > faces:
        mesh = mesh.simplify_quadric_decimation(face_count=faces)
    lo, hi = mesh.bounds
    s = HEIGHT / (hi[1] - lo[1])
    mesh.apply_translation((-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2))
    mesh.apply_scale(s)
    mesh.apply_translation((0, BOTTOM, 0))
    v = mesh.vertices
    u = (np.arctan2(v[:, 0], v[:, 2]) / (2 * np.pi)) + 0.5
    w = (v[:, 1] - BOTTOM) / HEIGHT
    mesh.visual = trimesh.visual.TextureVisuals(uv=np.clip(np.column_stack([u, w]), 0, 1))
    return mesh


def export(mesh: trimesh.Trimesh, out) -> None:
    """GLB with smooth vertex normals (the obsidian material needs them) and the UVs."""
    mesh.vertex_normals  # computed and cached, so the exporter writes them
    mesh.export(str(out), include_normals=True)


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    m = prepare(trimesh.load(src, force="mesh"))
    export(m, out)
    print(f"{out}: {len(m.faces)} faces, bounds {np.round(m.bounds, 3).tolist()}")
