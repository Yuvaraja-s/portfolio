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
