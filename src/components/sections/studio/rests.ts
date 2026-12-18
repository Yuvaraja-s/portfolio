/**
 * "Rests": sparse statements that come to rest one at a time while a
 * chapter's film plays behind, alternating sides. Pure timing helpers.
 */

export type Rest = { at: number; side: "left" | "right" };

/** `count` rests evenly spaced in (0.08, 0.92), sides alternating from the right. */
export function restsFor(count: number): Rest[] {
  const step = 0.84 / count;
  return Array.from({ length: count }, (_, i) => ({ at: 0.08 + (i + 0.5) * step, side: i % 2 ? "left" : "right" }));
}

const HOLD = 0.04;
const FADE = 0.06;

/** 1 within ±0.04 of its point, fading to 0 over the next 0.06 either side. */
export function restOpacity(local: number, at: number): number {
  const d = Math.abs(local - at);
  if (d <= HOLD) return 1;
  if (d >= HOLD + FADE) return 0;
  const t = 1 - (d - HOLD) / FADE;
  return t * t * (3 - 2 * t);
}

/** Progress 0..1 through a tall section whose stage is pinned: `top` is its rect top, `height` its height. */
export function sectionLocal(top: number, height: number, viewH: number): number {
  const run = height - viewH;
  if (run <= 0) return 0;
  return Math.min(1, Math.max(0, -top / run));
}
