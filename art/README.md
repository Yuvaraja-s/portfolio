# art/ — the city's pictures

Source for the pre-rendered chapter pictures. Nothing here ships; only the
optimised outputs in `public/city2/` and the manifest
`src/worlds/city/city2.json` do. Masters live in `art/raw/` (git-ignored).

## Setup

    python3 -m venv art/.venv && art/.venv/bin/pip install -r art/requirements.txt

## Render a key frame

    art/.venv/bin/python art/blender/render.py ch1_rooftop art/raw/ch1_rooftop.png --res 1920x1080 --seconds 1500
    art/.venv/bin/python -I art/tools/check_frame.py art/raw/ch1_rooftop.png --copy-side left

Each render writes `art/settings/<shot>.json` (seed, engine, samples,
resolution, assets, render time). Downloaded textures go in `art/raw/dl/`.

## Tests

    art/.venv/bin/python -m pytest art/tests -q            # fast
    art/.venv/bin/python -m pytest art/tests -q -m slow    # renders

## Encode for the site

    art/.venv/bin/python -I art/tools/encode.py

Writes `public/city2/ch{n}-{828,1280,1920}.{avif,webp}` (and `ch{n}.{mp4,webm}`
when a loop exists) and `src/worlds/city/city2.json`. It refuses to write the
manifest if any budget is broken (key frame ≤ 250 KB, phone total ≤ 2 MB,
desktop total ≤ 12 MB, each video ≤ 2.5 MB).

## Moving shots (optional, owner-run)

`comfyui/city_motion.ipynb` turns each key frame into a 5-second loop with
Wan 2.2 TI2V 5B, in-process (no server, no tunnel, no token). Prompts, seeds
and steps are in `settings/motion.json`; the graph is `comfyui/wan22_i2v.json`.

1. Upload the six `art/raw/<shot>.png` to Drive `MyDrive/city2/keyframes/`,
   plus `settings/motion.json` and `comfyui/wan22_i2v.json` to `MyDrive/city2/`.
2. Open the notebook in Colab (GPU runtime) and Run all.
3. Copy `MyDrive/city2/motion/<shot>.mp4` to `art/raw/` and re-run the encoder.

The notebook has not been run from this repository's CI (no GPU here).

## Secrets gate

    art/.venv/bin/python -I art/tools/scan_secrets.py --dist

## Poly Haven downloads (CC0)

    art/.venv/bin/python -I art/tools/fetch_polyhaven.py modular_fire_escape --res 2k
