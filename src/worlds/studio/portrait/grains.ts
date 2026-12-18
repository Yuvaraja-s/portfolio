/**
 * The home portrait's grains (art/tools/grains.py): parsing, and the two
 * motions the shader runs, mirrored here so they can be tested — the pour in
 * from below on arrival, and the lift-and-scatter into About, which depends
 * only on how far the transition has gone (so scrolling back reverses it).
 */

export type Grains = { count: number; pos: Float32Array; tone: Float32Array };

export function parseGrains(buf: ArrayBuffer): Grains {
  const f = new Float32Array(buf);
  const count = Math.floor(f.length / 4);
  const pos = new Float32Array(count * 3);
  const tone = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = f[i * 4];
    pos[i * 3 + 1] = f[i * 4 + 1];
    pos[i * 3 + 2] = f[i * 4 + 2];
    tone[i] = f[i * 4 + 3];
  }
  return { count, pos, tone };
}

const fract = (v: number) => v - Math.floor(v);
const ease = (t: number) => t * t * (3 - 2 * t);

/** Where a grain with random seed 0..1 is at scatter amount s (0 home, 1 lifted away). Same formula as the shader. */
export function grainAt(base: [number, number, number], seed: number, s: number): [number, number, number] {
  const e = ease(Math.min(1, Math.max(0, s)));
  const dx = (fract(seed * 7.13) - 0.5) * 1.6;
  const dy = 1.2 + fract(seed * 13.71) * 1.4;
  const dz = (fract(seed * 29.97) - 0.5) * 0.6;
  return [base[0] + dx * e, base[1] + dy * e, base[2] + dz * e];
}

/** A grain's height offset during the pour (p 0..1 over the pour; each grain starts after seed × half of it). */
export function pourAt(p: number, seed: number): number {
  const local = Math.min(1, Math.max(0, (p - seed * 0.5) / 0.5));
  return -(1 - ease(local)) * 2.5 + 0;
}
