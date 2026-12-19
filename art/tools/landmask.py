"""Rasterise Natural Earth land polygons to a 1-bit equirectangular mask.

Row 0 is latitude +90 (north), column 0 is longitude -180, bits MSB first.
Each cell's centre is tested with an even-odd rule across every ring of
every polygon, so holes (lakes) stay open.

Usage: python3 -I art/tools/landmask.py <land.geojson> <out.bin> [w h]
"""
import json
import sys


def _rings(features):
    for f in features:
        g = f.get("geometry") or {}
        t = g.get("type")
        if t == "Polygon":
            polys = [g["coordinates"]]
        elif t == "MultiPolygon":
            polys = g["coordinates"]
        else:
            continue
        for poly in polys:
            for ring in poly:
                yield [(float(x), float(y)) for x, y, *_ in ring]


def rasterise(features, w=360, h=180):
    rings = list(_rings(features))
    out = bytearray((w * h + 7) // 8)
    for row in range(h):
        lat = 90 - (row + 0.5) * 180 / h
        # crossings of this latitude with every edge, per ring (even-odd overall)
        xs = []
        for ring in rings:
            for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
                if (y1 > lat) != (y2 > lat):
                    xs.append(x1 + (lat - y1) * (x2 - x1) / (y2 - y1))
        xs.sort()
        for col in range(w):
            lon = -180 + (col + 0.5) * 360 / w
            n = 0
            for x in xs:
                if x > lon:
                    break
                n += 1
            if n & 1:
                i = row * w + col
                out[i >> 3] |= 0x80 >> (i & 7)
    return bytes(out)


def main(argv):
    src, dst = argv[1], argv[2]
    w, h = (int(argv[3]), int(argv[4])) if len(argv) > 4 else (360, 180)
    with open(src) as fh:
        data = json.load(fh)
    mask = rasterise(data["features"], w, h)
    with open(dst, "wb") as fh:
        fh.write(mask)
    print(f"{dst}: {len(mask)} bytes, {sum(bin(b).count('1') for b in mask)} land cells")


if __name__ == "__main__":
    main(sys.argv)
