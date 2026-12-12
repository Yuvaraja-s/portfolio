"""Chapter 4: street level on the avenue, looking up it. Storefronts glow in a
row on both sides; the road is wet and the puddles carry the strongest
reflections of the set. Copy sits centre, over the dark road and far haze."""
from lib import city

SHOT = {"chapter": 4, "copy_side": "center", "focus": 0.5, "lens_mm": 24, "exposure": 0.3}

NEAR = 70.0  # modelled facades up to here, procedural rows beyond


def build(assets):
    city.night_sky(light=0.04)
    far = city.facade_set(14, lit=0.1, strength=1.0)
    city.avenue(x0=-9, width=18, walk=5, y0=-30, y1=800, seed=14, height=(24, 55), grow=0.07,
                lamp_props_until=170, shops_until=170, cars=24, depth=22, wet=0.38, mats=far, puddle=0.42, road_tint=(0.45, 0.45, 0.45),
                rows_from=NEAR, rows_from_east=NEAR)
    # the near blocks, modelled: windows with rooms, shops in the ground floor
    city.close_facade(x_face=-14.0, y0=-20, cols=46, floors=(1, 8), floor_h=3.6, lit=0.3, seed=21,
                      shops=3, escapes=(8, 30), ac=0.15)
    city.close_facade(x_face=14.0, y0=-20, cols=46, floors=(1, 9), floor_h=3.6, lit=0.3, seed=22,
                      shops=3, escapes=(15,), ac=0.15, facing=-1)
    city.blocks(xmin=-300, xmax=-36, ymin=-40, ymax=800, seed=64, lit=0.06, height=(20, 60))
    city.blocks(xmin=36, xmax=300, ymin=-40, ymax=800, seed=65, lit=0.06, height=(20, 60))
    city.fog((0, 400, 40), (400, 900, 80), density=0.003, anisotropy=0.55, color=(0.56, 0.53, 0.48))
    city.rain(count=5000, area_min=(-13, 3, 0), area_max=(13, 40, 12), seed=8, length=(0.25, 0.5),
              width=0.004, strength=0.15)
    city.camera((-1.5, -10, 1.25), (0.0, 120, 5.0), lens_mm=SHOT["lens_mm"], fstop=4, focus=14)
