export type Box = { x: number; y: number; w: number; h: number };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The focus frame between two words at t (0–1). Edges moving outward lead over
 * the first half; edges moving inward follow over the second, so the frame
 * stretches across both words and then settles onto the new one.
 */
export function frameAt(t: number, from: Box, to: Box): Box {
  const lead = ease(Math.min(1, Math.max(0, 2 * t)));
  const trail = ease(Math.min(1, Math.max(0, 2 * t - 1)));
  const edge = (a: number, b: number, outward: boolean) => lerp(a, b, outward ? lead : trail);
  const left = edge(from.x, to.x, to.x < from.x);
  const top = edge(from.y, to.y, to.y < from.y);
  const right = edge(from.x + from.w, to.x + to.w, to.x + to.w > from.x + from.w);
  const bottom = edge(from.y + from.h, to.y + to.h, to.y + to.h > from.y + from.h);
  return { x: left, y: top, w: right - left, h: bottom - top };
}
