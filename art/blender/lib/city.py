"""Shared builders for the city key frames (bpy 5.3, Cycles CPU).

Everything here works on the current scene. Shots call these from build().
Units are metres; +z is up. Assets are read from the assets dir set by use_assets().
"""
from __future__ import annotations

import math
import random
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

ASSETS: Path = Path(".")
MODELS: Path = Path(__file__).resolve().parents[2] / "raw/models"  # decoded site glbs (meshopt stripped)
USED: list[str] = []
_IMAGES: dict[str, bpy.types.Image] = {}
_COLLECTIONS: dict[str, bpy.types.Collection] = {}


def use_assets(path: str | Path) -> None:
    global ASSETS
    ASSETS = Path(path)


def _note(name: str) -> None:
    if name not in USED:
        USED.append(name)


def image(name: str, non_color: bool = False) -> bpy.types.Image:
    key = f"{name}:{non_color}"
    if key not in _IMAGES:
        img = bpy.data.images.load(str(ASSETS / name))
        if non_color:
            img.colorspace_settings.name = "Non-Color"
        _IMAGES[key] = img
        _note(name)
    return _IMAGES[key]


def reset() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    USED.clear()
    _IMAGES.clear()
    _COLLECTIONS.clear()
    return bpy.context.scene


# ---------------------------------------------------------------- render

def setup_render(scene, *, res: tuple[int, int], seconds: int, samples: int = 256,
                 exposure: float = -0.9, look: str = "AgX - Medium High Contrast") -> None:
    scene.render.engine = "CYCLES"
    cy = scene.cycles
    cy.device = "CPU"
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.time_limit = seconds
    cy.use_denoising = True
    cy.denoiser = "OPENIMAGEDENOISE"
    cy.max_bounces = 8
    cy.diffuse_bounces = 3
    cy.glossy_bounces = 4
    cy.transmission_bounces = 4
    cy.volume_bounces = 1
    cy.sample_clamp_indirect = 6.0
    cy.blur_glossy = 0.5
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = look
    except TypeError:
        pass
    scene.view_settings.exposure = exposure
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_depth = "16"


# ---------------------------------------------------------------- world

def night_world(hdri: str = "hdri.hdr", strength: float = 0.06, tint=(0.6, 0.63, 0.68)) -> None:
    w = bpy.data.worlds.new("night")
    bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    n.clear()
    env = n.new("ShaderNodeTexEnvironment")
    env.image = image(hdri)
    mul = n.new("ShaderNodeMixRGB")
    mul.blend_type = "MULTIPLY"
    mul.inputs["Fac"].default_value = 1
    mul.inputs["Color2"].default_value = (*tint, 1)
    bg = n.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    out = n.new("ShaderNodeOutputWorld")
    l.new(env.outputs["Color"], mul.inputs["Color1"])
    l.new(mul.outputs["Color"], bg.inputs["Color"])
    l.new(bg.outputs["Background"], out.inputs["Surface"])


def sky_world(*, sun_elevation_deg: float, sun_rotation_deg: float = 180, strength: float = 0.25,
              air: float = 1.0, dust: float = 2.5, ozone: float = 1.0) -> None:
    """Physical (Nishita) sky; low sun for dawn."""
    w = bpy.data.worlds.new("sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    n.clear()
    sky = n.new("ShaderNodeTexSky")
    for kind in ("NISHITA", "MULTIPLE_SCATTERING", "SINGLE_SCATTERING"):
        try:
            sky.sky_type = kind
            break
        except TypeError:
            continue
    sky.sun_elevation = math.radians(sun_elevation_deg)
    sky.sun_rotation = math.radians(sun_rotation_deg)
    for attr, val in (("air_density", air), ("dust_density", dust), ("ozone_density", ozone)):
        if hasattr(sky, attr):
            setattr(sky, attr, val)
    bg = n.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    out = n.new("ShaderNodeOutputWorld")
    l.new(sky.outputs["Color"], bg.inputs["Color"])
    l.new(bg.outputs["Background"], out.inputs["Surface"])


# ---------------------------------------------------------------- materials

def _mapping(n, l, scale, world=False):
    tc = n.new("ShaderNodeTexCoord")
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    if world:
        geo = n.new("ShaderNodeNewGeometry")
        l.new(geo.outputs["Position"], mp.inputs["Vector"])
    else:
        l.new(tc.outputs["Object"], mp.inputs["Vector"])
    return tc, mp


def pbr(name: str, diff: str, nor: str, arm: str, scale: float, wet: float = 0,
        rough_mul: float = 1.0, tint=(1, 1, 1), world: bool = False, puddle: float = 0.47) -> bpy.types.Material:
    """Box-projected PBR set. wet > 0 adds puddles: a noise mask of near-mirror,
    darker, flat-normal pools, and darkens the rest 25% (wet surface)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    bsdf = n["Principled BSDF"]
    tc, mp = _mapping(n, l, scale, world)
    td = n.new("ShaderNodeTexImage"); td.image = image(diff)
    tn = n.new("ShaderNodeTexImage"); tn.image = image(nor, True)
    ta = n.new("ShaderNodeTexImage"); ta.image = image(arm, True)
    for t in (td, tn, ta):
        t.projection = "BOX"
        t.projection_blend = 0.2
        l.new(mp.outputs["Vector"], t.inputs["Vector"])
    tintn = n.new("ShaderNodeMixRGB"); tintn.blend_type = "MULTIPLY"; tintn.inputs["Fac"].default_value = 1
    tintn.inputs["Color2"].default_value = (*tint, 1)
    l.new(td.outputs["Color"], tintn.inputs["Color1"])
    nm = n.new("ShaderNodeNormalMap")
    l.new(tn.outputs["Color"], nm.inputs["Color"])
    sep = n.new("ShaderNodeSeparateColor")
    l.new(ta.outputs["Color"], sep.inputs["Color"])
    rough = n.new("ShaderNodeMath"); rough.operation = "MULTIPLY"; rough.inputs[1].default_value = rough_mul
    l.new(sep.outputs["Green"], rough.inputs[0])
    if not wet:
        l.new(tintn.outputs["Color"], bsdf.inputs["Base Color"])
        l.new(rough.outputs[0], bsdf.inputs["Roughness"])
        l.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
        return m
    noise = n.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = wet
    noise.inputs["Detail"].default_value = 8
    noise.inputs["Roughness"].default_value = 0.6
    l.new(mp.outputs["Vector"], noise.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = puddle
    ramp.color_ramp.elements[1].position = puddle + 0.09
    l.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    # Wet film everywhere: lower roughness, darker albedo.
    wet_r = n.new("ShaderNodeMath"); wet_r.operation = "MULTIPLY"; wet_r.inputs[1].default_value = 0.55
    l.new(rough.outputs[0], wet_r.inputs[0])
    r_mix = n.new("ShaderNodeMix"); r_mix.data_type = "FLOAT"
    l.new(ramp.outputs["Color"], r_mix.inputs["Factor"])
    l.new(wet_r.outputs[0], r_mix.inputs["A"])
    r_mix.inputs["B"].default_value = 0.015
    l.new(r_mix.outputs["Result"], bsdf.inputs["Roughness"])
    dark = n.new("ShaderNodeMixRGB"); dark.blend_type = "MULTIPLY"; dark.inputs["Fac"].default_value = 1
    dark.inputs["Color2"].default_value = (0.75, 0.75, 0.75, 1)
    l.new(tintn.outputs["Color"], dark.inputs["Color1"])
    c_mix = n.new("ShaderNodeMix"); c_mix.data_type = "RGBA"
    l.new(ramp.outputs["Color"], c_mix.inputs["Factor"])
    l.new(dark.outputs["Color"], c_mix.inputs["A"])
    c_mix.inputs["B"].default_value = (0.012, 0.012, 0.014, 1)
    l.new(c_mix.outputs["Result"], bsdf.inputs["Base Color"])
    n_mix = n.new("ShaderNodeMix"); n_mix.data_type = "VECTOR"
    l.new(ramp.outputs["Color"], n_mix.inputs["Factor"])
    l.new(nm.outputs["Normal"], n_mix.inputs["A"])
    geo = n.new("ShaderNodeNewGeometry")
    l.new(geo.outputs["Normal"], n_mix.inputs["B"])
    l.new(n_mix.outputs["Result"], bsdf.inputs["Normal"])
    return m


BRICK = ("brk_diff.jpg", "brk_nor.jpg", "brk_arm.jpg")
CONCRETE = ("fac_diff.jpg", "fac_nor.jpg", "fac_arm.jpg")
ASPHALT = ("asph_diff.jpg", "asph_nor.jpg", "asph_arm.jpg")


def facade(name: str, brick_set=BRICK, *, lit: float = 0.28, warm_ratio: float = 0.55, seed: int = 0,
           col: float = 2.6, floor: float = 3.4, win_w: float = 0.6, win_h: float = 0.55,
           strength: float = 2.4, tint=(1, 1, 1)) -> bpy.types.Material:
    """Masonry with a window grid. Per window (seeded by cell, object and seed):
    lit with probability `lit`; 3000 K or 4000 K (warm_ratio picks 3000 K);
    brightness 0.4–1.6x; 10% have curtains (dim, warmer); ceiling-light falloff
    inside each pane; a mullion; unlit panes are dark reflective glass."""
    m = pbr(name, *brick_set, scale=0.35, rough_mul=0.9, tint=tint)
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    bsdf = n["Principled BSDF"]
    geo = n.new("ShaderNodeNewGeometry")
    sep = n.new("ShaderNodeSeparateXYZ")
    l.new(geo.outputs["Position"], sep.inputs["Vector"])
    h = n.new("ShaderNodeMath"); h.operation = "ADD"
    l.new(sep.outputs["X"], h.inputs[0]); l.new(sep.outputs["Y"], h.inputs[1])

    def math_(op, a, b=None, v=None):
        node = n.new("ShaderNodeMath"); node.operation = op
        (l.new(a, node.inputs[0]) if not isinstance(a, (int, float)) else
         setattr(node.inputs[0], "default_value", a))
        if b is not None:
            (l.new(b, node.inputs[1]) if not isinstance(b, (int, float)) else
             setattr(node.inputs[1], "default_value", b))
        return node.outputs[0]

    def grid(src, size, fill):
        d = math_("DIVIDE", src, size)
        fr = math_("FRACT", d)
        # centred pane: |fr - .5| < fill/2
        c = math_("ABSOLUTE", math_("SUBTRACT", fr, 0.5))
        inside = math_("LESS_THAN", c, fill / 2)
        return inside, math_("FLOOR", d), fr

    wx, cx, fx = grid(h.outputs[0], col, win_w)
    wz, cz, fz = grid(sep.outputs["Z"], floor, win_h)
    # mullion: a thin bar in the middle of each pane
    mull = math_("GREATER_THAN", math_("ABSOLUTE", math_("SUBTRACT", fx, 0.5)), 0.012)
    pane = math_("MULTIPLY", math_("MULTIPLY", wx, wz), mull)
    # no windows in the ground floor band (shopfronts live there)
    above = math_("GREATER_THAN", sep.outputs["Z"], floor * 1.2)
    pane = math_("MULTIPLY", pane, above)
    nsep = n.new("ShaderNodeSeparateXYZ")
    l.new(geo.outputs["Normal"], nsep.inputs["Vector"])
    wall = math_("LESS_THAN", math_("ABSOLUTE", nsep.outputs["Z"]), 0.5)
    pane = math_("MULTIPLY", pane, wall)

    obj = n.new("ShaderNodeObjectInfo")
    cell = n.new("ShaderNodeCombineXYZ")
    l.new(cx, cell.inputs["X"]); l.new(cz, cell.inputs["Y"])
    l.new(math_("ADD", obj.outputs["Random"], seed * 0.137 + 0.5), cell.inputs["Z"])
    wn1 = n.new("ShaderNodeTexWhiteNoise"); wn1.noise_dimensions = "3D"
    l.new(cell.outputs["Vector"], wn1.inputs["Vector"])
    rnd = n.new("ShaderNodeSeparateColor")
    l.new(wn1.outputs["Color"], rnd.inputs["Color"])
    on = math_("GREATER_THAN", wn1.outputs["Value"], 1 - lit)
    lit_pane = math_("MULTIPLY", pane, on)

    # colour temperature: 3000 K or 4000 K
    warm = math_("LESS_THAN", rnd.outputs["Red"], warm_ratio)
    temp = math_("ADD", math_("MULTIPLY", warm, -1000), 4000)
    bb = n.new("ShaderNodeBlackbody")
    l.new(temp, bb.inputs["Temperature"])
    # curtains: 10% of lit panes dim to 30% and warm up
    curtain = math_("LESS_THAN", rnd.outputs["Blue"], 0.10)
    cur_k = math_("ADD", math_("MULTIPLY", curtain, -0.7), 1.0)
    bright = math_("ADD", math_("MULTIPLY", rnd.outputs["Green"], 1.2), 0.4)
    # ceiling light: brighter near the top of the pane
    fall = math_("ADD", math_("MULTIPLY", fz, 0.7), 0.45)
    s = math_("MULTIPLY", math_("MULTIPLY", math_("MULTIPLY", lit_pane, bright), cur_k), fall)
    s = math_("MULTIPLY", s, strength)
    l.new(bb.outputs["Color"], bsdf.inputs["Emission Color"])
    l.new(s, bsdf.inputs["Emission Strength"])

    # glass: smooth dark metal-ish panes, lit ones darker base so emission reads
    rough_link = next(lk for lk in nt.links if lk.to_socket == bsdf.inputs["Roughness"])
    gr = n.new("ShaderNodeMix"); gr.data_type = "FLOAT"
    l.new(pane, gr.inputs["Factor"])
    l.new(rough_link.from_socket, gr.inputs["A"]); gr.inputs["B"].default_value = 0.04
    l.new(gr.outputs["Result"], bsdf.inputs["Roughness"])
    base_link = next(lk for lk in nt.links if lk.to_socket == bsdf.inputs["Base Color"])
    bc = n.new("ShaderNodeMix"); bc.data_type = "RGBA"
    l.new(pane, bc.inputs["Factor"])
    l.new(base_link.from_socket, bc.inputs["A"]); bc.inputs["B"].default_value = (0.01, 0.011, 0.013, 1)
    l.new(bc.outputs["Result"], bsdf.inputs["Base Color"])
    met = n.new("ShaderNodeMath"); met.operation = "MULTIPLY"; met.inputs[1].default_value = 0.8
    l.new(pane, met.inputs[0])
    l.new(met.outputs[0], bsdf.inputs["Metallic"])
    return m


def emissive(name: str, color, strength: float, base=(0, 0, 0)) -> bpy.types.Material:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Emission Color"].default_value = (*color[:3], 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


def plain(name: str, color, roughness: float = 0.6, metallic: float = 0.0) -> bpy.types.Material:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color[:3], 1)
    b.inputs["Roughness"].default_value = roughness
    b.inputs["Metallic"].default_value = metallic
    return m


def glass(name: str = "glass", roughness: float = 0.02) -> bpy.types.Material:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.9, 0.95, 1, 1)
    b.inputs["Roughness"].default_value = roughness
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["IOR"].default_value = 1.45
    return m


# ---------------------------------------------------------------- geometry

def box(name: str, loc, size, mat=None, rot=(0, 0, 0)) -> bpy.types.Object:
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    if mat:
        me.materials.append(mat)
    return o


def plane(name: str, loc, size, mat=None, rot=(0, 0, 0)) -> bpy.types.Object:
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    if mat:
        me.materials.append(mat)
    return o


def building(name: str, loc, size, mat, *, trim=None, cornice: bool = True,
             tank: bool = False, rng: random.Random | None = None) -> list[bpy.types.Object]:
    """A block with a parapet, a cornice band and optional rooftop water tank.
    loc is the centre of the footprint at ground level."""
    rng = rng or random.Random(0)
    x, y, z0 = loc
    w, d, h = size
    trim = trim or plain("trim", (0.05, 0.05, 0.055), 0.7)
    objs = [box(name, (x, y, z0 + h / 2), (w, d, h), mat)]
    if cornice:
        objs.append(box(name + "_cornice", (x, y, z0 + h - 0.6), (w + 0.5, d + 0.5, 0.35), trim))
        objs.append(box(name + "_band", (x, y, z0 + 4.4), (w + 0.25, d + 0.25, 0.3), trim))
    # parapet ring
    t = 0.3
    for dx, dy, sx, sy in ((0, d / 2 - t / 2, w, t), (0, -d / 2 + t / 2, w, t),
                           (w / 2 - t / 2, 0, t, d), (-w / 2 + t / 2, 0, t, d)):
        objs.append(box(name + "_par", (x + dx, y + dy, z0 + h + 0.5), (sx, sy, 1.0), trim))
    if tank:
        objs += water_tank((x + rng.uniform(-w / 4, w / 4), y + rng.uniform(-d / 4, d / 4), z0 + h))
    return objs


def water_tank(base) -> list[bpy.types.Object]:
    """Timber water tank on a steel stand, the city's rooftop silhouette."""
    x, y, z = base
    wood = plain("tank_wood", (0.07, 0.05, 0.035), 0.85)
    steel = plain("tank_steel", (0.04, 0.04, 0.045), 0.5, 0.8)
    out = []
    for dx in (-1.3, 1.3):
        for dy in (-1.3, 1.3):
            out.append(box("tank_leg", (x + dx, y + dy, z + 2.0), (0.2, 0.2, 4.0), steel))
    out.append(box("tank_deck", (x, y, z + 4.1), (3.4, 3.4, 0.2), steel))
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1.7, depth=4.2, location=(x, y, z + 6.3))
    body = bpy.context.object; body.data.materials.append(wood); out.append(body)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=1.85, radius2=0.1, depth=1.4, location=(x, y, z + 9.1))
    roof = bpy.context.object; roof.data.materials.append(wood); out.append(roof)
    for hz in (5.0, 6.3, 7.6):
        bpy.ops.mesh.primitive_torus_add(major_radius=1.72, minor_radius=0.03, location=(x, y, z + hz))
        hoop = bpy.context.object; hoop.data.materials.append(steel); out.append(hoop)
    return out


# ---------------------------------------------------------------- props (glTF)

def _source(path: str) -> bpy.types.Collection:
    """Import a glTF once into a hidden collection; instance it with prop()."""
    if path in _COLLECTIONS:
        return _COLLECTIONS[path]
    col = bpy.data.collections.new(Path(path).stem)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        col.objects.link(o)
    # put the source at the origin, feet on z=0
    roots = [o for o in new if o.parent is None]
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
    if pts:
        minz = min(p.z for p in pts)
        cx = (min(p.x for p in pts) + max(p.x for p in pts)) / 2
        cy = (min(p.y for p in pts) + max(p.y for p in pts)) / 2
        for r in roots:
            r.location -= Vector((cx, cy, minz))
        col["height"] = max(p.z for p in pts) - minz
    else:
        col["height"] = 1.0
    _COLLECTIONS[path] = col
    _note(Path(path).name)
    return col


def prop(path: str, loc, *, rot_z: float = 0.0, height: float | None = None,
         scale: float = 1.0) -> bpy.types.Object:
    col = _source(path)
    e = bpy.data.objects.new(col.name + "_i", None)
    e.instance_type = "COLLECTION"
    e.instance_collection = col
    k = (height / col["height"]) if height else scale
    e.scale = (k, k, k)
    e.location = loc
    e.rotation_euler = (0, 0, rot_z)
    bpy.context.collection.objects.link(e)
    return e


# ---------------------------------------------------------------- lights

def spot(loc, aim, *, power: float, kelvin: float = 2200, size_deg: float = 110, blend: float = 0.6,
         radius: float = 0.15) -> bpy.types.Object:
    L = bpy.data.lights.new("spot", "SPOT")
    L.energy = power
    L.spot_size = math.radians(size_deg)
    L.spot_blend = blend
    L.color = kelvin_rgb(kelvin)
    L.shadow_soft_size = radius
    o = bpy.data.objects.new("spot", L)
    bpy.context.collection.objects.link(o)
    o.location = loc
    look(o, aim)
    return o


def point(loc, *, power: float, kelvin: float = 3000, radius: float = 0.1, color=None) -> bpy.types.Object:
    L = bpy.data.lights.new("pt", "POINT")
    L.energy = power
    L.color = color or kelvin_rgb(kelvin)
    L.shadow_soft_size = radius
    o = bpy.data.objects.new("pt", L)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return o


def area(loc, aim, *, power: float, size=(1, 1), kelvin: float = 5000, color=None) -> bpy.types.Object:
    L = bpy.data.lights.new("area", "AREA")
    L.energy = power
    L.shape = "RECTANGLE"
    L.size, L.size_y = size
    L.color = color or kelvin_rgb(kelvin)
    o = bpy.data.objects.new("area", L)
    bpy.context.collection.objects.link(o)
    o.location = loc
    look(o, aim)
    return o


def kelvin_rgb(k: float) -> tuple[float, float, float]:
    """Approximate blackbody RGB (linear-ish, normalised), Tanner Helland's fit."""
    t = k / 100
    r = 255 if t <= 66 else 329.698727446 * ((t - 60) ** -0.1332047592)
    g = (99.4708025861 * math.log(t) - 161.1195681661) if t <= 66 else 288.1221695283 * ((t - 60) ** -0.0755148492)
    b = 255 if t >= 66 else (0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307)
    c = [max(0, min(255, v)) / 255 for v in (r, g, b)]
    return tuple(v ** 2.2 for v in c)


def sodium_lamp(loc, *, power: float = 2800, facing: float = 0.0, arm: float = 1.6,
                height: float = 6.0) -> list[bpy.types.Object]:
    """Poly Haven street_lamp_01 with a 2200 K spot under the head, aimed down.
    The volume (fog) turns it into a visible cone and the wet road into a pool."""
    x, y, z = loc
    p = prop(str(ASSETS / "lamp/street_lamp_01.gltf"), loc, rot_z=facing, height=height)
    for o in p.instance_collection.all_objects:
        o.visible_shadow = False
    hx = x + math.cos(facing) * arm * 0.0
    head = (hx, y, z + height - 0.25)
    s = spot(head, (hx, y, z), power=power, kelvin=2200, size_deg=115, blend=0.7, radius=0.12)
    bulb = point((hx, y, z + height - 0.15), power=power * 0.04, kelvin=2200, radius=0.08)
    return [p, s, bulb]


# ---------------------------------------------------------------- storefronts & signs

def cut(wall: bpy.types.Object, loc, size, rot_z: float = 0.0) -> bpy.types.Object:
    """Boolean-subtract a box from wall; the cutter never renders."""
    c = box("cutter", loc, size, rot=(0, 0, rot_z))
    c.hide_render = True
    c.display_type = "WIRE"
    mod = wall.modifiers.new("cut", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = c
    mod.solver = "EXACT"
    return c


def shopfront(loc, size, *, kind: str = "warm", facing: float = 0.0, seed: int = 0,
              wall: bpy.types.Object | None = None) -> list[bpy.types.Object]:
    """A recessed glass storefront: dark frame, glass pane, an interior box lit by
    a gradient (bright at the ceiling, dim at the floor) with shelf silhouettes,
    and a sign band above. Never a flat white panel.
    loc: centre of the opening at ground level; facing: z-rotation of the outward normal (+x at 0)."""
    rng = random.Random(seed)
    w, h = size
    depth = 3.0
    col = {"warm": (1.0, 0.62, 0.34), "cool": (0.78, 0.88, 1.0), "dim": (0.9, 0.55, 0.3),
           "red": (1.0, 0.25, 0.2)}[kind]
    strength = {"warm": 1.6, "cool": 1.3, "dim": 0.45, "red": 0.9}[kind]
    out = []
    root = bpy.data.objects.new("shop", None)
    bpy.context.collection.objects.link(root)
    root.location = loc
    root.rotation_euler = (0, 0, facing)
    frame = plain("shop_frame", (0.015, 0.015, 0.017), 0.35, 0.6)
    # interior: back wall glows with a vertical gradient
    back = bpy.data.materials.new("shop_back"); back.use_nodes = True
    n, l = back.node_tree.nodes, back.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.05, 0.045, 0.04, 1)
    tc = n.new("ShaderNodeTexCoord"); sx = n.new("ShaderNodeSeparateXYZ")
    l.new(tc.outputs["Generated"], sx.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.08, 0.08, 0.08, 1)
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    l.new(sx.outputs["Z"], ramp.inputs["Fac"])
    b.inputs["Emission Color"].default_value = (*col, 1)
    mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = strength
    l.new(ramp.outputs["Color"], mul.inputs[0])
    l.new(mul.outputs[0], b.inputs["Emission Strength"])
    parts = [
        box("shop_back", (-depth, 0, h / 2), (0.1, w, h), back),
        box("shop_floor", (-depth / 2, 0, 0.02), (depth, w, 0.04), plain("shop_fl", (0.03, 0.03, 0.03), 0.3)),
        box("shop_ceil", (-depth / 2, 0, h), (depth, w, 0.05), emissive("shop_ceil", col, strength * 0.6)),
        box("shop_glass", (-0.15, 0, h / 2), (0.02, w - 0.2, h - 0.2), glass("shop_glass", 0.03)),
        box("shop_sill", (0, 0, 0.25), (0.3, w, 0.5), frame),
        box("shop_head", (0, 0, h + 0.35), (0.3, w + 0.4, 0.7), frame),
        box("shop_l", (0, -w / 2, h / 2), (0.3, 0.2, h), frame),
        box("shop_r", (0, w / 2, h / 2), (0.3, 0.2, h), frame),
    ]
    # mullions
    for i in range(1, rng.randint(2, 3)):
        parts.append(box("shop_mul", (-0.1, -w / 2 + i * w / 3, h / 2), (0.08, 0.06, h), frame))
    # shelf silhouettes against the glow
    for i in range(rng.randint(2, 4)):
        parts.append(box("shelf", (-depth + 0.6, rng.uniform(-w / 2 + 0.6, w / 2 - 0.6), rng.uniform(0.6, h * 0.7)),
                         (0.5, rng.uniform(0.6, 1.6), rng.uniform(0.3, 1.2)), frame))
    # interior light that spills onto the pavement
    L = bpy.data.lights.new("shopL", "AREA"); L.energy = 60 * strength * w; L.shape = "RECTANGLE"
    L.size, L.size_y = w * 0.8, 0.4
    L.color = col
    lo = bpy.data.objects.new("shopL", L); bpy.context.collection.objects.link(lo)
    lo.location = (-1.0, 0, h - 0.3)
    lo.rotation_euler = (0, math.radians(-60), 0)
    parts.append(lo)
    for p in parts:
        p.parent = root
    if wall is not None:
        ox, oy, oz = loc
        back = -(depth + 0.3) / 2 + 0.2
        cut(wall, (ox + math.cos(facing) * back, oy + math.sin(facing) * back, oz + (h + 0.7) / 2),
            (depth + 0.6, w + 0.4, h + 0.7), facing)
    out += parts + [root]
    return out


def neon(points, color, loc, *, strength: float = 30, radius: float = 0.035, facing: float = 0.0,
         light: float = 40) -> list[bpy.types.Object]:
    """A bent glass tube along local 2D points (in the y-z plane), with a soft light."""
    cu = bpy.data.curves.new("neon", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for i, (py, pz) in enumerate(points):
        sp.points[i].co = (0, py, pz, 1)
    o = bpy.data.objects.new("neon", cu)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (0, 0, facing)
    o.data.materials.append(emissive("neon_m", color, strength, base=color))
    cy = sum(p[0] for p in points) / len(points)
    cz = sum(p[1] for p in points) / len(points)
    L = bpy.data.lights.new("neonL", "POINT"); L.energy = light; L.color = color[:3]; L.shadow_soft_size = 0.4
    lo = bpy.data.objects.new("neonL", L); bpy.context.collection.objects.link(lo)
    lo.parent = o
    lo.location = (0.4, cy, cz)
    return [o, lo]


RED = (0.89, 0.15, 0.21)
CYAN = (0.18, 0.72, 1.0)
AMBER = (1.0, 0.55, 0.18)


# ---------------------------------------------------------------- atmosphere

def fog(loc, size, *, density: float = 0.0045, anisotropy: float = 0.6, color=(0.55, 0.57, 0.6)):
    m = bpy.data.materials.new("fog")
    m.use_nodes = True
    n = m.node_tree.nodes
    n.remove(n["Principled BSDF"])
    v = n.new("ShaderNodeVolumePrincipled")
    v.inputs["Density"].default_value = density
    v.inputs["Anisotropy"].default_value = anisotropy
    v.inputs["Color"].default_value = (*color, 1)
    m.node_tree.links.new(v.outputs["Volume"], n["Material Output"].inputs["Volume"])
    o = box("fog", loc, size, m)
    o.visible_shadow = False
    return o


def rain(*, count: int, area_min, area_max, length=(0.35, 0.8), width: float = 0.006,
         tilt_deg: float = 8, seed: int = 3, strength: float = 0.25) -> bpy.types.Object:
    """Rain for stills: thin glossy streaks that catch the lamps, slightly emissive
    so distant ones read against dark facades."""
    rng = random.Random(seed)
    me = bpy.data.meshes.new("rain")
    bm = bmesh.new()
    tilt = math.radians(tilt_deg)
    for _ in range(count):
        x = rng.uniform(area_min[0], area_max[0])
        y = rng.uniform(area_min[1], area_max[1])
        z = rng.uniform(area_min[2], area_max[2])
        ln = rng.uniform(*length)
        dx, dz = math.sin(tilt) * ln, math.cos(tilt) * ln
        a = rng.uniform(0, math.pi)
        ox, oy = math.cos(a) * width, math.sin(a) * width
        v = [bm.verts.new((x - ox, y - oy, z)), bm.verts.new((x + ox, y + oy, z)),
             bm.verts.new((x + ox + dx, y + oy, z + dz)), bm.verts.new((x - ox + dx, y - oy, z + dz))]
        bm.faces.new(v)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("rain", me)
    bpy.context.collection.objects.link(o)
    m = bpy.data.materials.new("rain_m")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.8, 0.85, 0.9, 1)
    b.inputs["Roughness"].default_value = 0.05
    b.inputs["Transmission Weight"].default_value = 0.9
    b.inputs["Alpha"].default_value = 0.5
    b.inputs["Emission Color"].default_value = (0.75, 0.8, 0.9, 1)
    b.inputs["Emission Strength"].default_value = strength
    me.materials.append(m)
    o.visible_shadow = False
    return o


# ---------------------------------------------------------------- camera

def look(o: bpy.types.Object, target) -> None:
    d = Vector(target) - Vector(o.location)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(loc, look_at, *, lens_mm: float, fstop: float = 2.8, focus: float | None = None,
           shift_y: float = 0.0) -> bpy.types.Object:
    c = bpy.data.cameras.new("cam")
    c.lens = lens_mm
    c.shift_y = shift_y
    c.clip_end = 3000
    if focus:
        c.dof.use_dof = True
        c.dof.focus_distance = focus
        c.dof.aperture_fstop = fstop
    o = bpy.data.objects.new("cam", c)
    bpy.context.collection.objects.link(o)
    o.location = loc
    look(o, look_at)
    bpy.context.scene.camera = o
    return o


# ---------------------------------------------------------------- districts

def facade_set(seed: int, *, lit: float = 0.28, strength: float = 1.3) -> list[bpy.types.Material]:
    """Four facade looks so neighbours differ: warm brick, dark brick, two concretes.
    Window bays are 1.5–2.4 m with panes about 0.8–1.2 m wide (pre-war to postwar)."""
    return [
        facade(f"brick_a{seed}", BRICK, lit=lit, seed=seed, strength=strength, col=1.7, floor=3.3,
               win_w=0.5, win_h=0.5),
        facade(f"brick_b{seed}", BRICK, lit=lit * 0.8, seed=seed + 1, strength=strength, tint=(0.55, 0.5, 0.48),
               col=1.5, floor=3.1, win_w=0.55, win_h=0.52),
        facade(f"conc_a{seed}", CONCRETE, lit=lit, seed=seed + 2, strength=strength, warm_ratio=0.4,
               col=2.4, floor=3.6, win_w=0.5, win_h=0.55),
        facade(f"conc_b{seed}", CONCRETE, lit=lit * 0.9, seed=seed + 3, strength=strength, tint=(0.4, 0.4, 0.42),
               col=1.6, floor=3.4, win_w=0.6, win_h=0.58),
    ]


def avenue(*, x0: float = 14, width: float = 18, walk: float = 5, y0: float = -30, y1: float = 700,
           cross_every: float = 95, cross_w: float = 14, seed: int = 1, lit: float = 0.28,
           height=(24, 70), grow: float = 0.08, mats=None, lamps_every: float = 27,
           lamp_props_until: float = 120, shops_until: float = 0, cars: int = 40, depth: float = 24,
           wet: float = 0.5, tanks: float = 0.15, rows_from: float | None = None,
           rows_from_east: float | None = None,
           mats_east=None, lamp_sides=(-1, 1), puddle: float = 0.47, road_tint=(1, 1, 1)) -> dict:
    """An avenue along +y from x0 to x0+width, sidewalks, building rows on both
    sides broken by cross streets, sodium lamps, and traffic lights (head/tail).
    Buildings get taller with distance (grow m per m of y).
    Returns {"buildings": [...], "centre_x": float}."""
    rng = random.Random(seed)
    mats = mats or facade_set(seed, lit=lit)
    trim = plain("trim", (0.04, 0.04, 0.045), 0.7)
    road = pbr("asphalt", *ASPHALT, scale=0.18, wet=wet, rough_mul=0.6, puddle=puddle, tint=road_tint)
    pave = pbr("pavement", *CONCRETE, scale=0.5, wet=wet * 1.2, rough_mul=0.5, tint=(0.5, 0.5, 0.5))
    cx = x0 + width / 2
    L = y1 - y0
    plane("road", (cx, (y0 + y1) / 2, 0), (width + 2 * walk + 600, L + 200), road)
    for side in (-1, 1):
        box("curb", (cx + side * (width / 2 + walk / 2), (y0 + y1) / 2, 0.075), (walk, L, 0.15), pave)
    blds = []
    for side in (-1, 1):
        face_x = cx + side * (width / 2 + walk)
        start = rows_from if side < 0 else rows_from_east
        y = y0 if start is None else start
        while y < y1:
            # cross street gap
            if (y - y0) % cross_every > cross_every - cross_w:
                y += cross_w
                continue
            w = rng.uniform(12, 28)
            hgt = rng.uniform(*height) + max(0, y) * grow * rng.uniform(0.5, 1.5)
            d = depth
            bx = face_x + side * d / 2
            pool = mats_east if (side > 0 and mats_east) else mats
            m = pool[rng.randrange(len(pool))]
            objs = building(f"b{side}_{int(y)}", (bx, y + w / 2, 0), (d, w - 0.4, hgt), m, trim=trim,
                            tank=rng.random() < tanks, rng=rng)
            blds.append(objs[0])
            if y < shops_until:
                facing = math.pi if side > 0 else 0.0
                sw = min(w - 3, rng.uniform(5, 9))
                shopfront((face_x, y + w / 2, 0), (sw, 3.4), kind=rng.choice(["warm", "warm", "cool", "dim"]),
                          facing=facing, seed=rng.randrange(1 << 20), wall=objs[0])
            y += w
    # lamps
    y = y0 + 8
    while y < y1:
        for side in lamp_sides:
            x = cx + side * (width / 2 + 0.7)
            if y < lamp_props_until:
                sodium_lamp((x, y + (side > 0) * lamps_every / 2, 0.15), facing=0.0 if side < 0 else math.pi)
            else:
                spot((x, y + (side > 0) * lamps_every / 2, 6.0), (x - side * 2, y + (side > 0) * lamps_every / 2, 0),
                     power=2800, kelvin=2200, size_deg=115, blend=0.7)
        y += lamps_every
    traffic(cx, width, y0 + 20, y1, cars, rng)
    return {"buildings": blds, "centre_x": cx}


def traffic(cx: float, width: float, y0: float, y1: float, count: int, rng: random.Random) -> None:
    """Cars as dark bodies with head lights (towards camera, right lanes) and
    tail lights (away, left lanes)."""
    body = plain("car", (0.02, 0.02, 0.022), 0.25, 0.6)
    tail = emissive("tail", (1.0, 0.04, 0.03), 30)
    head = emissive("head", (1.0, 0.92, 0.8), 40)
    for _ in range(count):
        y = rng.uniform(y0, y1)
        lane = rng.choice([-1, 1]) * rng.choice([width * 0.17, width * 0.36])
        x = cx + lane
        away = lane < 0
        box("car", (x, y, 0.75), (1.9, 4.5, 1.1), body)
        box("car_top", (x, y + 0.3, 1.55), (1.7, 2.2, 0.6), body)
        ly = y - 2.26 if away else y + 2.26
        for dx in (-0.7, 0.7):
            box("lamp", (x + dx, ly, 0.85), (0.3, 0.06, 0.12), tail if away else head)


def blocks(*, xmin: float, xmax: float, ymin: float, ymax: float, seed: int, lit: float = 0.2,
           height=(20, 80), street: float = 16, size=(30, 60), mats=None, grow: float = 0.0,
           tanks: float = 0.2) -> list[bpy.types.Object]:
    """Fill an area with blocks of buildings (skyline filler, no lamps)."""
    rng = random.Random(seed)
    mats = mats or facade_set(seed + 100, lit=lit)
    trim = plain("trim", (0.04, 0.04, 0.045), 0.7)
    out = []
    x = xmin
    while x < xmax:
        bw = min(rng.uniform(*size), xmax - x)
        if bw < 8:
            break
        y = ymin
        while y < ymax:
            bd = min(rng.uniform(*size), ymax - y)
            if bd < 8:
                break
            hgt = rng.uniform(*height) + max(0, y) * grow * rng.uniform(0.5, 1.5)
            objs = building(f"k{int(x)}_{int(y)}", (x + bw / 2, y + bd / 2, 0), (bw - 1, bd - 1, hgt),
                            mats[rng.randrange(len(mats))], trim=trim, cornice=rng.random() < 0.6,
                            tank=rng.random() < tanks, rng=rng)
            out.append(objs[0])
            y += bd + (street if rng.random() < 0.5 else 0.5)
        x += bw + street
    return out


def night_sky(*, zenith=(0.003, 0.003, 0.0033), horizon=(0.045, 0.03, 0.018), hdri: str = "hdri.hdr",
              light: float = 0.03, glow_height: float = 0.18, light_tint=(1.0, 0.82, 0.66)) -> None:
    """What the camera sees: a dark zenith fading to a warm light-pollution glow
    at the horizon. What lights the scene: the dim night HDRI."""
    w = bpy.data.worlds.new("night_sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    n.clear()
    env = n.new("ShaderNodeTexEnvironment"); env.image = image(hdri)
    bg_l = n.new("ShaderNodeBackground"); bg_l.inputs["Strength"].default_value = light
    tint = n.new("ShaderNodeMixRGB"); tint.blend_type = "MULTIPLY"; tint.inputs["Fac"].default_value = 1
    tint.inputs["Color2"].default_value = (*light_tint, 1)
    l.new(env.outputs["Color"], tint.inputs["Color1"])
    l.new(tint.outputs["Color"], bg_l.inputs["Color"])
    tc = n.new("ShaderNodeTexCoord")
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"], sep.inputs["Vector"])
    mr = n.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.0
    mr.inputs["From Max"].default_value = glow_height
    l.new(sep.outputs["Z"], mr.inputs["Value"])
    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].color = (*horizon, 1)
    ramp.color_ramp.elements[1].color = (*zenith, 1)
    l.new(mr.outputs["Result"], ramp.inputs["Fac"])
    bg_c = n.new("ShaderNodeBackground"); bg_c.inputs["Strength"].default_value = 1.0
    l.new(ramp.outputs["Color"], bg_c.inputs["Color"])
    lp = n.new("ShaderNodeLightPath")
    mix = n.new("ShaderNodeMixShader")
    l.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    l.new(bg_l.outputs["Background"], mix.inputs[1])
    l.new(bg_c.outputs["Background"], mix.inputs[2])
    out = n.new("ShaderNodeOutputWorld")
    l.new(mix.outputs["Shader"], out.inputs["Surface"])


# ---------------------------------------------------------------- close-up facade

BRICK2K = ("brick_4/brick_4_diff_2k.jpg", "brick_4/brick_4_nor_gl_2k.jpg", "brick_4/brick_4_arm_2k.jpg")


def close_facade(*, x_face: float, y0: float, cols: int, floors: tuple[int, int], col: float = 1.9,
                 floor_h: float = 3.3, win_w: float = 1.0, win_h: float = 1.75, sill: float = 0.85,
                 lit: float = 0.35, seed: int = 5, ac: float = 0.12, curtains: float = 0.35,
                 brick=None, escapes: tuple[int, ...] = (), wet_tint=(0.62, 0.58, 0.56), facing: int = 1,
                 shops: int = 0) -> dict:
    """A modelled masonry facade in the y-z plane at x = x_face, facing +x.
    Windows are recessed 0.28 m with stone sills and lintels, double-hung sashes,
    and a room behind each pane: lit rooms have a ceiling light (2700–4000 K),
    some have curtains; some windows carry an AC unit. Fire escapes stack on the
    given column indices. Building mass sits at x < x_face (facing=+1) or x > x_face
    (facing=-1, built mirrored by a half-turn about the facade's centre line).
    shops > 0 opens the ground floor into storefronts every `shops` bays."""
    before = set(bpy.data.objects)
    rng = random.Random(seed)
    brick = brick or pbr("brick_close", *BRICK2K, scale=0.9, rough_mul=0.75, tint=wet_tint, world=True)
    stone = plain("sill", (0.32, 0.3, 0.27), 0.45)
    sash = plain("sash", (0.012, 0.012, 0.013), 0.35, 0.3)
    room_wall = plain("room_wall", (0.35, 0.3, 0.25), 0.8)
    pane = glass("pane", 0.015)
    t = 0.45  # wall thickness
    rec = 0.28
    f0, f1 = floors
    width = cols * col
    yc = y0 + width / 2
    out = {"objects": []}

    def B(name, loc, size, mat):
        o = box(name, loc, size, mat)
        out["objects"].append(o)
        return o

    # ground floor + parapet as solid brick, a cornice of stone
    base = B("fac_base", (x_face - t / 2, yc, f0 * floor_h / 2), (t, width, f0 * floor_h), brick)
    if shops:
        for c in range(0, cols - shops + 1, shops):
            sy = y0 + (c + shops / 2) * col
            shopfront((x_face, sy, 0), (shops * col - 1.0, min(3.4, f0 * floor_h - 0.9)),
                      kind=rng.choice(["warm", "warm", "cool", "dim", "warm"]), facing=0.0,
                      seed=rng.randrange(1 << 20), wall=base)
    top = f1 * floor_h
    B("fac_top", (x_face - t / 2, yc, top + 0.9), (t, width, 1.8), brick)
    B("fac_cornice", (x_face + 0.1, yc, top + 1.9), (0.6, width + 0.4, 0.3), stone)
    B("mass", (x_face - t - 3.4 - 8, yc, (top + 1.8) / 2), (16, width, top + 1.8), plain("mass", (0.02, 0.02, 0.02)))
    pier_w = col - win_w
    for f in range(f0, f1):
        z = f * floor_h
        # spandrel below sill, band above lintel
        B("spand", (x_face - t / 2, yc, z + sill / 2), (t, width, sill), brick)
        head = floor_h - sill - win_h
        B("band", (x_face - t / 2, yc, z + sill + win_h + head / 2), (t, width, head), brick)
        for c in range(cols):
            yy = y0 + c * col
            B("pier", (x_face - t / 2, yy + pier_w / 2, z + sill + win_h / 2), (t, pier_w, win_h), brick)
            wy = yy + pier_w + win_w / 2
            wz = z + sill + win_h / 2
            # stone sill and lintel
            B("sill", (x_face + 0.03, wy, z + sill - 0.05), (0.16 + rec, win_w + 0.16, 0.1), stone)
            B("lintel", (x_face - 0.02, wy, z + sill + win_h + 0.09), (0.08, win_w + 0.2, 0.18), stone)
            # sash: outer frame, meeting rail, glass
            gx = x_face - rec
            for dz in (-win_h / 2 + 0.03, win_h / 2 - 0.03, 0.0):
                B("rail", (gx, wy, wz + dz), (0.07, win_w, 0.06), sash)
            for dy in (-win_w / 2 + 0.03, win_w / 2 - 0.03):
                B("stile", (gx, wy + dy, wz), (0.07, 0.06, win_h), sash)
            B("pane", (gx, wy, wz), (0.01, win_w - 0.06, win_h - 0.06), pane)
            # room behind
            lit_here = rng.random() < lit
            rd = 3.2
            rx = x_face - t - rd / 2
            B("room", (rx - rd / 2 + 0.05, wy, z + floor_h / 2), (0.1, col, floor_h), room_wall)
            B("room_fl", (rx, wy, z + 0.02), (rd, col, 0.04), plain("room_fl", (0.08, 0.06, 0.045), 0.5))
            B("room_ce", (rx, wy, z + floor_h - 0.02), (rd, col, 0.04), room_wall)
            if lit_here:
                k = rng.choice([2700, 3000, 3000, 3500, 4000])
                L = bpy.data.lights.new("roomL", "AREA")
                L.energy = rng.uniform(70, 160)
                L.shape = "RECTANGLE"; L.size, L.size_y = 0.8, 0.8
                L.color = kelvin_rgb(k)
                lo = bpy.data.objects.new("roomL", L); bpy.context.collection.objects.link(lo)
                lo.location = (rx - 0.4, wy, z + floor_h - 0.1)
                lo.rotation_euler = (0, 0, 0)  # area lights emit along -z: down
                # a lamp on a table makes a warm hotspot on the back wall
                if rng.random() < 0.4:
                    point((rx - 1.0, wy + rng.uniform(-0.5, 0.5), z + 1.1), power=rng.uniform(8, 20), kelvin=2600,
                          radius=0.15)
            if rng.random() < curtains:
                cm = bpy.data.materials.new("curtain"); cm.use_nodes = True
                cb = cm.node_tree.nodes["Principled BSDF"]
                cb.inputs["Base Color"].default_value = (*rng.choice([(0.6, 0.5, 0.35), (0.5, 0.45, 0.4), (0.4, 0.15, 0.1)]), 1)
                cb.inputs["Roughness"].default_value = 0.9
                cb.inputs["Subsurface Weight"].default_value = 0.0
                cb.inputs["Transmission Weight"].default_value = 0.35
                drawn = rng.uniform(0.35, 1.0)
                B("curtain", (gx - 0.15, wy - win_w / 2 + win_w * drawn / 2, wz), (0.02, win_w * drawn, win_h + 0.1), cm)
            if ac and rng.random() < ac and f > f0:
                prop(str(MODELS / "exterior_aircon_unit.glb"), (x_face + 0.05, wy, z + sill - 0.02),
                     rot_z=math.pi / 2, height=0.5)
    for c in escapes:
        yy = y0 + c * col + col
        for f in range(f0, f1, 3):
            prop(str(ASSETS / "modular_fire_escape/modular_fire_escape_2k.gltf"),
                 (x_face + 0.75, yy, f * floor_h - 0.2), rot_z=math.pi / 2, height=3 * floor_h)
    if facing < 0:
        pivot = bpy.data.objects.new("facade_pivot", None)
        bpy.context.collection.objects.link(pivot)
        pivot.location = (x_face, yc, 0)
        pivot.rotation_euler = (0, 0, math.pi)
        for o in set(bpy.data.objects) - before:
            if o.parent is None and o is not pivot and o.name.startswith("cutter") is False:
                o.parent = pivot
                o.location = (o.location.x - x_face, o.location.y - yc, o.location.z)
        for o in set(bpy.data.objects) - before:
            if o.name.startswith("cutter") and o.parent is None:
                o.parent = pivot
                o.location = (o.location.x - x_face, o.location.y - yc, o.location.z)
    return out


def storm_clouds(*, z0: float = 140, z1: float = 320, size: float = 3000, density: float = 0.02,
                 scale: float = 0.004, seed: float = 1.0) -> bpy.types.Object:
    """A volumetric cloud deck: noise-shaped density, flat-ish bottom."""
    m = bpy.data.materials.new("clouds")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.remove(n["Principled BSDF"])
    geo = n.new("ShaderNodeNewGeometry")
    noise = n.new("ShaderNodeTexNoise")
    noise.noise_dimensions = "4D"
    noise.inputs["W"].default_value = seed
    noise.inputs["Scale"].default_value = scale * 100
    noise.inputs["Detail"].default_value = 8
    noise.inputs["Roughness"].default_value = 0.6
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.01, 0.01, 0.025)
    l.new(geo.outputs["Position"], mp.inputs["Vector"])
    l.new(mp.outputs["Vector"], noise.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.45
    ramp.color_ramp.elements[1].position = 0.7
    l.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    sep = n.new("ShaderNodeSeparateXYZ")
    l.new(geo.outputs["Position"], sep.inputs["Vector"])
    base = n.new("ShaderNodeMapRange")
    base.inputs["From Min"].default_value = z0
    base.inputs["From Max"].default_value = z0 + 40
    l.new(sep.outputs["Z"], base.inputs["Value"])
    mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
    l.new(ramp.outputs["Color"], mul.inputs[0]); l.new(base.outputs["Result"], mul.inputs[1])
    d = n.new("ShaderNodeMath"); d.operation = "MULTIPLY"; d.inputs[1].default_value = density
    l.new(mul.outputs[0], d.inputs[0])
    v = n.new("ShaderNodeVolumePrincipled")
    v.inputs["Color"].default_value = (0.5, 0.5, 0.52, 1)
    v.inputs["Anisotropy"].default_value = 0.3
    l.new(d.outputs[0], v.inputs["Density"])
    l.new(v.outputs["Volume"], n["Material Output"].inputs["Volume"])
    o = box("clouds", (0, size / 3, (z0 + z1) / 2), (size, size, z1 - z0), m)
    o.visible_shadow = True
    return o
