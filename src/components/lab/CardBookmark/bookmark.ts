/** SVG path of a card with a half-round notch cut up into its bottom edge, centred at cx. */
export function bookmarkPath(w: number, h: number, notch: { cx: number; r: number }): string {
  const { cx, r } = notch;
  return `M0 0 H${w} V${h} H${cx + r} A${r} ${r} 0 0 0 ${cx - r} ${h} H0 Z`;
}

/** Small deterministic PRNG (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fade = (t: number) => t * t * (3 - 2 * t);

/**
 * size × size smooth value noise (three octaves on wrapping lattices), stretched
 * to 0–255. The same seed always gives the same field.
 */
export function noiseField(size: number, seed: number): Uint8ClampedArray {
  const next = rng(seed);
  const octaves = [4, 8, 16].map((cells, i) => ({ cells, weight: 1 / 2 ** i, lattice: Array.from({ length: cells * cells }, next) }));
  const raw = new Float32Array(size * size);
  let lo = Infinity, hi = -Infinity;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (const { cells, weight, lattice } of octaves) {
        const fx = (x / size) * cells, fy = (y / size) * cells;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fade(fx - x0), ty = fade(fy - y0);
        const at = (i: number, j: number) => lattice[(j % cells) * cells + (i % cells)];
        const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx;
        const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
        v += (top + (bottom - top) * ty) * weight;
      }
      raw[y * size + x] = v;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  const out = new Uint8ClampedArray(size * size);
  const span = hi - lo || 1;
  for (let i = 0; i < raw.length; i++) out[i] = Math.round(((raw[i] - lo) / span) * 255);
  return out;
}
