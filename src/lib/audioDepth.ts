/** How the sound follows the dive's depth (depthNorm: 0 at the surface, 1 on the seabed). */

const OPEN = 18000;
const CLOSED = 500;

/** Master low-pass cutoff in Hz: open at the surface, 500 Hz on the seabed, exponential between. */
export function cutoffFor(norm: number): number {
  const n = Math.min(1, Math.max(0, norm));
  if (n === 0) return OPEN;
  if (n === 1) return CLOSED;
  return OPEN * Math.pow(CLOSED / OPEN, n);
}

/** Gain of the pressure hum: silent down to norm 0.4, rising to 0.04 on the seabed. */
export function humFor(norm: number): number {
  const t = (Math.min(1, norm) - 0.4) / 0.6;
  return t <= 0 ? 0 : 0.04 * t * t;
}
