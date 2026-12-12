"""Download Poly Haven assets (CC0) into art/raw/dl/<id>/ at a chosen resolution.

python -I art/tools/fetch_polyhaven.py <id> [<id> ...] [--res 2k] [--kind gltf|tex]
Writes art/raw/dl/<id>/... and appends source URLs to art/raw/dl/urls.txt.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1] / "raw/dl"
API = "https://api.polyhaven.com/files/"


def get(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "portfolio-art-pipeline"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def files_for(info: dict, res: str, kind: str) -> list[tuple[str, str]]:
    """[(relative path, url)] for a model's gltf + includes, or a texture's jpg maps."""
    out = []
    if kind == "gltf":
        g = info["gltf"][res]["gltf"]
        out.append((pathlib.Path(g["url"]).name, g["url"]))
        for rel, inc in g.get("include", {}).items():
            out.append((rel, inc["url"]))
    else:
        for m in ("Diffuse", "nor_gl", "arm", "Rough", "AO", "Displacement"):
            if m in info and res in info[m] and "jpg" in info[m][res]:
                u = info[m][res]["jpg"]["url"]
                out.append((pathlib.Path(u).name, u))
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="+")
    ap.add_argument("--res", default="2k")
    ap.add_argument("--kind", default="gltf", choices=["gltf", "tex"])
    a = ap.parse_args(argv)
    for aid in a.ids:
        info = json.loads(get(API + aid))
        dst = ROOT / aid
        for rel, url in files_for(info, a.res, a.kind):
            p = dst / rel
            if p.exists():
                continue
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(get(url))
            with open(ROOT / "urls.txt", "a") as f:
                f.write(f"{aid}/{rel} {url}\n")
        print("fetched", aid, sum(1 for _ in dst.rglob("*") if _.is_file()), "files")
    return 0


if __name__ == "__main__":
    sys.exit(main())
