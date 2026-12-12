"""Chapter 6: the skyline at dawn. Amber low sun (physical sky, sun 2° up,
off to the right), the rain thinning, most windows off, wet roofs catching
the sky. The upper middle stays calm for the contact copy."""
import math

from lib import city

SHOT = {"chapter": 6, "copy_side": "center", "focus": 0.5, "lens_mm": 35, "exposure": -2.2}


def build(assets):
    # sun low in the east (+y), pushed right of frame so the middle stays calm
    city.sky_world(sun_elevation_deg=2.0, sun_rotation_deg=62, strength=0.35, dust=3.0, air=1.2)
    sun = city.spot((0, 0, 0), (0, 1, 0), power=0)  # placeholder removed below
    import bpy
    bpy.data.objects.remove(sun)
    L = bpy.data.lights.new("sun", "SUN"); L.energy = 2.2; L.color = city.kelvin_rgb(2600); L.angle = math.radians(2)
    so = bpy.data.objects.new("sun", L); bpy.context.collection.objects.link(so)
    so.rotation_euler = (math.radians(88), 0, math.radians(62 + 180))
    mats = city.facade_set(66, lit=0.035, strength=0.9)
    city.blocks(xmin=-700, xmax=700, ymin=60, ymax=1400, seed=86, lit=0.035, height=(30, 110), grow=0.04,
                mats=mats, size=(30, 55), tanks=0.3)
    city.blocks(xmin=-350, xmax=350, ymin=1400, ymax=2200, seed=87, lit=0.03, height=(120, 300), size=(40, 60),
                mats=mats, tanks=0.0)
    # our roof in the foreground: wet tar, a low parapet
    roof = city.pbr("roof", *city.CONCRETE, scale=0.6, wet=0.7, rough_mul=0.6, tint=(0.3, 0.3, 0.31), puddle=0.4)
    trim = city.plain("roof_trim", (0.05, 0.05, 0.055), 0.6)
    city.box("tower", (0, 20, 60), (60, 40, 120), mats[0])
    city.box("deck", (0, 20, 120.1), (60, 40, 0.2), roof)
    city.box("parapet", (0, 39.7, 120.6), (60, 0.5, 1.0), trim)
    city.fog((0, 1100, 150), (3000, 2400, 300), density=0.0009, anisotropy=0.75, color=(0.62, 0.56, 0.5))
    city.rain(count=1500, area_min=(-12, 10, 112), area_max=(12, 50, 132), seed=13, length=(0.2, 0.4),
              width=0.003, strength=0.05)
    city.camera((3, 37.5, 122.1), (0, 400, 100), lens_mm=SHOT["lens_mm"], fstop=5.6, focus=200)
