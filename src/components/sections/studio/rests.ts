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

const HANDOVER = 0.04; // half-width of a crossfade between neighbours

const ramp = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Item i of `count` holds the whole of its share of the scroll (i/count..(i+1)/count)
 * and crossfades with its neighbour within ±0.04 of the handover; the first is up
 * from the very start and the last to the very end, so the stage is never empty.
 */
export function restOpacity(local: number, i: number, count: number): number {
  const fadeIn = i === 0 ? 1 : ramp(local, i / count - HANDOVER, i / count + HANDOVER);
  const fadeOut = i === count - 1 ? 1 : 1 - ramp(local, (i + 1) / count - HANDOVER, (i + 1) / count + HANDOVER);
  return fadeIn * fadeOut;
}

/** Progress 0..1 through a tall section whose stage is pinned: `top` is its rect top, `height` its height. */
export function sectionLocal(top: number, height: number, viewH: number): number {
  const run = height - viewH;
  if (run <= 0) return 0;
  return Math.min(1, Math.max(0, -top / run));
}
