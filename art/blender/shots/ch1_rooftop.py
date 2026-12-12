"""Chapter 1: from a tower roof edge, 30 storeys up, over the avenue's glow.
Copy sits left (dark sky, dark blocks); the avenue and a rooftop water tank
carry the right two-thirds."""
import math

from lib import city

SHOT = {"chapter": 1, "copy_side": "left", "focus": 0.7, "lens_mm": 28, "exposure": -0.3}

ROOF = 100.0


def build(assets):
    city.night_sky(light=0.05)
    # the avenue runs along +y; the camera stands on a tower west of it
    av = city.avenue(x0=30, width=20, y0=-40, rows_from=8, y1=900, seed=11, lit=0.2, height=(26, 60), grow=0.1,
                     lamp_props_until=0, cars=70, depth=26)
    # west side: the copy side, darker blocks with few lit windows
    city.blocks(xmin=-420, xmax=-12, ymin=-60, ymax=900, seed=21, lit=0.05, height=(25, 75), grow=0.05)
    # east side beyond the avenue rows, and midtown far ahead
    city.blocks(xmin=90, xmax=520, ymin=-60, ymax=900, seed=31, lit=0.14, height=(30, 90), grow=0.08)
    city.blocks(xmin=-200, xmax=300, ymin=900, ymax=1500, seed=41, lit=0.16, height=(80, 220), size=(35, 50))

    # our tower: roof deck, parapet at the edge in the foreground
    roof = city.pbr("roof", *city.CONCRETE, scale=0.6, wet=0.8, rough_mul=0.7, tint=(0.35, 0.35, 0.36))
    trim = city.plain("roof_trim", (0.05, 0.05, 0.055), 0.6)
    city.box("tower", (8, -14, ROOF / 2), (34, 34, ROOF), city.facade("tower_f", city.CONCRETE, lit=0.2, seed=5, strength=1.3))
    city.box("deck", (8, -14, ROOF + 0.1), (34, 34, 0.2), roof)
    city.box("parapet", (8, 3.3, ROOF + 0.6), (34, 0.5, 1.0), trim)
    city.box("parapet_cap", (8, 3.3, ROOF + 1.12), (34.4, 0.7, 0.08), trim)
    # rooftop kit on the left (silhouettes in the calm area)
    city.prop(str(city.MODELS / "exterior_aircon_unit.glb"), (-1, -2, ROOF + 0.2), rot_z=0.3,
              height=1.4)
    city.box("vent", (3, -6, ROOF + 1.0), (1.2, 1.2, 1.8), trim)
    # the water tank on the right third, against the glow
    nb = city.facade("nb_f", city.BRICK, lit=0.18, seed=9, strength=1.3, col=1.7, win_w=0.5, win_h=0.5)
    city.building("neighbour", (20, 42, 0), (16, 18, 86), nb, tank=False)
    city.water_tank((20, 42, 86.5))
    # a red aircraft-warning light on the tank roof: the frame's one red
    city.box("beacon", (20, 42, 96.3), (0.15, 0.15, 0.15), city.emissive("beacon", city.RED, 60))

    # air: haze over the whole city, catches the street light and makes the glow
    city.fog((0, 600, 110), (2000, 2000, 220), density=0.0012, anisotropy=0.5, color=(0.56, 0.53, 0.48))
    city.rain(count=7000, area_min=(-20, 9, ROOF - 14), area_max=(50, 70, ROOF + 16), seed=3,
              length=(0.25, 0.55), width=0.004, strength=0.3)

    city.camera((10, 2.3, ROOF + 2.3), (-26, 202, 44), lens_mm=SHOT["lens_mm"], fstop=4, focus=60)
