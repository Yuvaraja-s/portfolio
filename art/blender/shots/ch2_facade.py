"""Chapter 2: up against a wet brick face, 7 floors up, fire escapes zig-zagging
down; warm rooms close by; the street 24 m below (camera tilted down 35°).
Facade on the left third; copy sits right over the dark far side."""
import math

from lib import city

SHOT = {"chapter": 2, "copy_side": "right", "focus": 0.3, "lens_mm": 24, "exposure": 0.9}


def build(assets):
    city.night_sky(light=0.04)
    east = city.facade_set(52, lit=0.06, strength=0.7)
    city.avenue(x0=5, width=18, y0=-40, y1=600, rows_from=62, seed=12, lit=0.22, height=(22, 45), grow=0.06,
                lamp_props_until=140, cars=30, depth=20, mats_east=east, lamp_sides=(-1,), shops_until=0)
    city.close_facade(x_face=0.0, y0=-6, cols=36, floors=(1, 10), lit=0.38, seed=7, escapes=(3, 13, 24))
    city.blocks(xmin=55, xmax=400, ymin=-60, ymax=700, seed=62, lit=0.05, height=(20, 60))
    city.fog((0, 300, 60), (800, 900, 120), density=0.004, anisotropy=0.55, color=(0.56, 0.53, 0.48))
    city.rain(count=4500, area_min=(1.5, 6, 2), area_max=(24, 50, 28), seed=5, length=(0.25, 0.5),
              width=0.004, strength=0.15)
    yaw, pitch = math.radians(-5), math.radians(-35)
    eye = (11.0, -4.0, 22.0)
    d = (math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch))
    city.camera(eye, (eye[0] + d[0] * 20, eye[1] + d[1] * 20, eye[2] + d[2] * 20), lens_mm=SHOT["lens_mm"],
                fstop=5.6, focus=18)
