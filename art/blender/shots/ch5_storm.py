"""Chapter 5: from a stone ledge 45 m up, over the avenue in a heavy storm.
Lightning glows far off inside the cloud deck; rain three times the street
shot's. No figure: the live hero supplies it. Copy sits right."""
import math

from lib import city

SHOT = {"chapter": 5, "copy_side": "right", "focus": 0.3, "lens_mm": 28, "exposure": 0.5}


def build(assets):
    city.night_sky(light=0.03, horizon=(0.03, 0.03, 0.032), zenith=(0.004, 0.0042, 0.0046))
    city.avenue(x0=-9, width=18, walk=5, y0=-30, y1=900, seed=15, lit=0.1, height=(26, 70), grow=0.08,
                lamp_props_until=0, cars=60, depth=24, wet=0.5, puddle=0.42, road_tint=(0.5, 0.5, 0.5),
                rows_from_east=110, mats_east=city.facade_set(55, lit=0.05, strength=1.0))
    city.blocks(xmin=-400, xmax=-38, ymin=-60, ymax=1000, seed=75, lit=0.1, height=(25, 90), grow=0.05)
    city.blocks(xmin=40, xmax=400, ymin=110, ymax=1000, seed=76, lit=0.06, height=(25, 90), grow=0.05)
    # our ledge: the cornice of the east building the camera stands on
    stone = city.pbr("ledge", *city.CONCRETE, scale=0.8, wet=1.2, rough_mul=0.6, tint=(0.45, 0.44, 0.42))
    city.box("ledge", (14.6, -19, 90.2), (1.4, 41, 0.5), stone)
    city.box("ledge_lip", (13.95, -19, 89.85), (0.15, 41, 0.25), stone)
    city.box("ledge_end", (14.6, 1.45, 89.85), (1.4, 0.15, 0.25), stone)
    city.box("our_wall", (23, -20, 80), (16, 40, 160), city.facade("our_f", city.BRICK, lit=0.0, seed=3))
    # storm: low cloud deck, lightning glow inside it far down the avenue
    city.storm_clouds(z0=150, z1=330, density=0.03)
    for L in (city.area((-60, 1300, 265), (-60, 1300, 400), power=1.2e8, size=(400, 400), kelvin=7500),
              city.area((-60, 1300, 140), (-60, 1300, 0), power=2e6, size=(400, 400), kelvin=7500)):
        L.visible_camera = False  # only its glow in the cloud deck shows
    city.fog((0, 500, 75), (900, 1400, 150), density=0.0028, anisotropy=0.5, color=(0.55, 0.55, 0.56))
    city.rain(count=26000, area_min=(-12, 6, 66), area_max=(40, 70, 112), seed=11, length=(0.3, 0.7),
              width=0.0045, strength=0.12, tilt_deg=14)
    yaw, pitch = math.radians(16.7), math.radians(-7)
    eye = (14.5, -0.6, 92.0)
    d = (math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch))
    city.camera(eye, (eye[0] + d[0] * 50, eye[1] + d[1] * 50, eye[2] + d[2] * 50), lens_mm=SHOT["lens_mm"],
                fstop=4, focus=60)
