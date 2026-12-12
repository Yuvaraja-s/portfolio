"""Smoke test: one lamp, one facade, wet ground, fog."""
import math

from lib import city

SHOT = {"chapter": 0, "copy_side": "left", "focus": 0.6, "lens_mm": 28}


def build(assets):
    city.night_world()
    road = city.pbr("asphalt", *city.ASPHALT, scale=0.18, wet=0.5, rough_mul=0.6)
    city.plane("road", (0, 20, 0), (30, 60), road)
    fac = city.facade("brick", city.BRICK, seed=1)
    b = city.building("b1", (14, 20, 0), (10, 30, 30), fac)[0]
    city.shopfront((9.0, 14, 0), (6, 3.2), kind="warm", facing=math.pi, wall=b)
    city.sodium_lamp((5, 10, 0), facing=math.pi)
    city.fog((0, 20, 15), (60, 80, 30))
    city.camera((-3, -6, 1.6), (6, 16, 3), lens_mm=SHOT["lens_mm"])
