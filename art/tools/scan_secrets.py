"""Secrets gate: no API keys, tokens, tunnels or local endpoints in the repo or dist/.

python -I art/tools/scan_secrets.py [--dist]   (exit 1 on any hit)
"""
from __future__ import annotations

import argparse
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PATTERNS = [
    r"hf_[A-Za-z0-9]{30,}",
    r"sk-[A-Za-z0-9]{20,}",
    r"ngrok",
    r"trycloudflare",
    r"(localhost|127\.0\.0\.1):\d{2,5}",
    r"api[_-]?key\s*[:=]\s*['\"][^'\"]+",
    r"Authorization:\s*Bearer\s+\S{12,}",
]
# the documented Vite dev-server URL is not an endpoint anyone can reach
ALLOW = [re.compile(r"localhost:5173/portfolio/")]
SKIP = ("public/themes/", "package-lock.json", "art/tools/scan_secrets.py", "art/tests/test_scan_secrets.py")
BINARY = (".glb", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".mp4", ".webm", ".hdr", ".woff", ".woff2",
          ".ico", ".bin", ".ktx2", ".mp3", ".ogg", ".wav")


def find(paths) -> list[tuple[str, int, str]]:
    rx = [(p, re.compile(p)) for p in PATTERNS]
    hits = []
    for path in paths:
        path = pathlib.Path(path)
        try:
            text = path.read_text(errors="ignore")
        except (OSError, UnicodeDecodeError):
            continue
        for i, line in enumerate(text.splitlines(), 1):
            if any(a.search(line) for a in ALLOW):
                continue
            for pat, r in rx:
                if r.search(line):
                    hits.append((str(path), i, pat))
    return hits


def tracked() -> list[pathlib.Path]:
    out = subprocess.run(["git", "ls-files"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return [ROOT / f for f in out.splitlines() if not f.startswith(SKIP) and not f.endswith(BINARY)]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dist", action="store_true")
    a = ap.parse_args(argv)
    paths = tracked()
    if a.dist:
        paths += [p for p in (ROOT / "dist").rglob("*") if p.is_file() and not p.name.endswith(BINARY)]
    hits = find(paths)
    for f, line, pat in hits:
        print(f"HIT {f}:{line}  /{pat}/")
    print(f"scanned {len(paths)} files, {len(hits)} hits")
    return 1 if hits else 0


if __name__ == "__main__":
    sys.exit(main())
