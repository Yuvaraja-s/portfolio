/**
 * Chapter transitions on the film plane. These mirror the GLSL in FilmPlane
 * (same formulas) so their properties can be tested: a mask is 0 at the
 * start, 1 at the end, and only grows with progress, so scrolling back
 * reverses a transition exactly.
 */

/** Half-width of the wipe's soft, lime-lit edge. */
export const WIPE_EDGE = 0.06;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Ink wipe: a noisy diagonal front that sweeps the new frame in from the left. `noise` is 0..1 (value noise in the shader). */
export function wipeMask(st: [number, number], t: number, noise = 0.5): number {
  const e = 0.75 * (st[0] * 0.8 + (1 - st[1]) * 0.2) + 0.25 * noise;
  const p = t * (1 + 2 * WIPE_EDGE) - WIPE_EDGE;
  return smooth(e - WIPE_EDGE, e + WIPE_EDGE, p);
}

/** Fade up from black (under the grain scatter). */
export function fadeMask(t: number): number {
  return smooth(0, 1, t);
}
