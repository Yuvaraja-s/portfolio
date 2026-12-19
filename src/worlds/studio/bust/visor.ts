/** Stack "lift the visor": timing and pointer maths for the liquid mask. Pure, entry-safe. */

export const VISOR = {
  /** Seconds for the opening to halve: it flows shut in about a second. */
  halfLife: 0.3,
  /** Reduced motion: a soft spotlight that lingers instead of liquid. */
  stillHalfLife: 0.9,
  /** Brush radius, as a share of the view's height. */
  radius: 0.075,
} as const;

/** The share of the mask kept after dt seconds (a stalled frame counts as 0.1 s). */
export function fadeFor(dt: number, reduced = false): number {
  const t = Math.min(Math.max(dt, 0), 0.1);
  return Math.pow(0.5, t / (reduced ? VISOR.stillHalfLife : VISOR.halfLife));
}

/** Viewport pixels → mask uv (0..1, y up). */
export function toMaskUV(x: number, y: number, w: number, h: number): [number, number] {
  return [x / w, 1 - y / h];
}

/** Splats along a stroke from a to b (uv, aspect-corrected by the caller): half a radius apart, 1..16. */
export function strokeSteps(a: [number, number], b: [number, number], radius: number): number {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return Math.min(16, Math.max(1, Math.ceil(d / (radius * 0.5))));
}
