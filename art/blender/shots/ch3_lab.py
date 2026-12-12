"""Chapter 3, THE LAB: an underground workshop. Bare concrete, 5000 K tubes over
a steel workbench (desk, chemistry set, microscope), pipes and ducts overhead,
damp floor; one red practical. Copy sits left, in the dark half of the room."""
import math
import random

from lib import city

SHOT = {"chapter": 3, "copy_side": "left", "focus": 0.68, "lens_mm": 35, "exposure": 0.2}

W, D, H = 9.0, 12.0, 3.6   # room x, y, z


def tex(id_, scale, **kw):
    return city.pbr(id_, f"{id_}/{id_}_diff_2k.jpg", f"{id_}/{id_}_nor_gl_2k.jpg", f"{id_}/{id_}_arm_2k.jpg",
                    scale=scale, world=True, **kw)


def build(assets):
    rng = random.Random(3)
    city.night_sky(light=0.0)
    floor = tex("concrete_floor_worn_001", 0.35, wet=0.9, rough_mul=0.9, tint=(0.55, 0.55, 0.55))
    wall = tex("concrete_wall_008", 0.3, rough_mul=1.0, tint=(0.5, 0.5, 0.5))
    ceil = tex("painted_concrete", 0.3, tint=(0.35, 0.35, 0.36))
    city.box("floor", (0, D / 2 - 3, -0.05), (W, D + 6, 0.1), floor)
    city.box("ceiling", (0, D / 2 - 3, H + 0.05), (W, D + 6, 0.1), ceil)
    city.box("wall_l", (-W / 2 - 0.1, D / 2 - 3, H / 2), (0.2, D + 6, H), wall)
    city.box("wall_r", (W / 2 + 0.1, D / 2 - 3, H / 2), (0.2, D + 6, H), wall)
    city.box("wall_b", (0, D + 0.1, H / 2), (W, 0.2, H), wall)
    city.box("wall_f", (0, -6.1, H / 2), (W, 0.2, H), wall)
    # beams and ducts overhead
    beam = city.plain("beam", (0.05, 0.05, 0.055), 0.5, 0.7)
    for y in (-1.0, 3.0, 7.0, 11.0):
        city.box("beam", (0, y, H - 0.25), (W, 0.3, 0.5), beam)
    pipe = city.plain("pipe", (0.06, 0.05, 0.04), 0.4, 0.9)
    for i, (x, z, r) in enumerate([(-4.4, 3.0, 0.09), (-4.1, 3.2, 0.06), (4.4, 2.9, 0.12), (4.05, 3.25, 0.05)]):
        bpy_cyl(f"pipe{i}", (x, D / 2, z), r, D, pipe)
    city.prop(str(city.MODELS / "modular_airduct_rectangular_01.glb"), (2.5, 9.0, H - 1.3), rot_z=math.pi / 2,
              height=1.0)

    # the workbench on the right: desk, chemistry set, microscope
    bx, by = 2.4, 4.2
    desk = f"{assets}/metal_office_desk/metal_office_desk_2k.gltf"
    city.prop(desk, (bx, by, 0), rot_z=math.pi, scale=1.0)
    city.prop(f"{assets}/chemistry_set/" + _gltf(assets, "chemistry_set"), (bx - 0.35, by + 0.05, 0.79),
              rot_z=math.pi + 0.15, scale=1.0)
    city.prop(f"{assets}/industrial_microscope/" + _gltf(assets, "industrial_microscope"),
              (bx + 0.6, by - 0.05, 0.79), rot_z=math.pi - 0.5, scale=1.0)
    # bench clutter: boxes and a stool silhouette
    dark = city.plain("clutter", (0.05, 0.045, 0.04), 0.7)
    for i in range(5):
        city.box("crate", (3.6 - rng.uniform(0, 0.4), 6.5 + i * 0.9, 0.3 + (i % 2) * 0.3),
                 (0.7, 0.8, 0.6 + (i % 2) * 0.6), dark)
    shelf = city.plain("shelf", (0.03, 0.03, 0.033), 0.5, 0.8)
    for z in (0.4, 1.2, 2.0, 2.8):
        city.box("shelf", (3.95, 9.5, z), (0.5, 3.0, 0.04), shelf)
        for k in range(4):
            city.box("bin", (3.9, 8.3 + k * 0.75, z + 0.2), (0.4, 0.5, 0.35), dark)

    # pegboard of tools on the right wall behind the bench
    board = city.plain("pegboard", (0.05, 0.042, 0.03), 0.85)
    city.box("pegboard", (4.42, 4.2, 1.7), (0.03, 2.4, 1.2), board)
    tool = city.plain("tool", (0.06, 0.06, 0.065), 0.35, 0.9)
    for i in range(14):
        city.box("tool", (4.38, 3.15 + (i % 7) * 0.32, 1.35 + (i // 7) * 0.55),
                 (0.03, rng.uniform(0.04, 0.12), rng.uniform(0.18, 0.4)), tool)
    # a terminal on the bench: the only screen (faint cyan)
    city.box("monitor", (bx + 0.1, by + 0.35, 1.05), (0.05, 0.55, 0.34), dark).rotation_euler = (0, 0, math.pi / 2 + 0.3)
    city.box("screen", (bx + 0.1, by + 0.32, 1.05), (0.01, 0.5, 0.3), city.emissive("screen", (0.08, 0.3, 0.42), 0.5)).rotation_euler = (0, 0, math.pi / 2 + 0.3)
    # stool and hanging cables
    city.box("stool_seat", (bx - 0.6, by - 0.9, 0.68), (0.36, 0.36, 0.05), dark)
    for k in range(3):
        a_ = k * 2.094
        city.box("stool_leg", (bx - 0.6 + 0.13 * math.cos(a_), by - 0.9 + 0.13 * math.sin(a_), 0.33), (0.03, 0.03, 0.66), dark)
    for i in range(4):
        bpy_cyl(f"cable{i}", (bx - 1.2 + i * 0.7, by + 1.2, H - 0.7 - i * 0.12), 0.006, 1.2, dark).rotation_euler = (0, 0, 0)
    # light: 5000 K tubes over the bench only; the left half stays dark
    tube = f"{assets}/mounted_fluorescent_lights/mounted_fluorescent_lights_2k.gltf"
    for (x, y, on) in [(2.4, 4.2, True), (2.4, 7.6, True), (-2.2, 3.0, False), (-2.2, 7.6, False)]:
        city.prop(tube, (x, y, H - 0.05), rot_z=math.pi / 2, scale=1.0).rotation_euler = (math.pi, 0, math.pi / 2)
        if on:
            city.area((x, y, H - 0.12), (x, y, 0), power=220, size=(0.5, 0.9), kelvin=5000)
            city.box("tube_glow", (x, y, H - 0.1), (0.06, 1.2, 0.03), city.emissive("tube", city.kelvin_rgb(5000), 12))
    # the red practical: a caged work lamp on the far wall
    city.box("red_lamp", (4.35, 6.0, 1.9), (0.1, 0.18, 0.18), city.emissive("red_lamp", city.RED, 40))
    city.point((4.1, 6.0, 1.9), power=25, color=city.RED, radius=0.08)
    # a cold spill from a stairwell door on the far left, for depth
    city.box("door", (-4.45, 10.5, 1.1), (0.05, 1.0, 2.2), city.emissive("door", city.kelvin_rgb(6500), 0.6))
    city.area((-4.0, 10.5, 1.2), (0, 10.5, 0.8), power=30, size=(1.0, 2.0), kelvin=6500)

    city.fog((0, D / 2 - 3, H / 2), (W, D + 6, H), density=0.012, anisotropy=0.6, color=(0.6, 0.6, 0.6))
    city.camera((-1.2, -1.6, 1.5), (1.2, 4.6, 0.95), lens_mm=SHOT["lens_mm"], fstop=2.8, focus=6.4)


def _gltf(assets, id_):
    import pathlib
    return next(p.name for p in pathlib.Path(assets, id_).glob("*.gltf"))


def bpy_cyl(name, loc, r, length, mat):
    import bpy
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=r, depth=length, location=loc,
                                        rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    o.name = name
    o.data.materials.append(mat)
    return o
