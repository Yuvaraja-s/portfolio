export type Pt = { x: number; y: number };

const n = (v: number) => String(+v.toFixed(2));

/**
 * One SVG path through every dot: each hop is a quadratic arc whose control
 * point is the hop's midpoint lifted up by `hop` × the hop's length.
 */
export function pathThrough(points: Pt[], hop = 0.35): string {
  if (points.length === 0) return "";
  let d = `M${n(points[0].x)} ${n(points[0].y)}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 - hop * len;
    d += ` Q${n(cx)} ${n(cy)} ${n(b.x)} ${n(b.y)}`;
  }
  return d;
}

/**
 * How visible each step is for a line drawn to `progress` (0–1 of its length):
 * a step fades in over `ramp` and is fully shown as the line reaches its stop.
 */
export function stepReveal(progress: number, stops: number[], ramp = 0.06): number[] {
  return stops.map((s) => Math.min(1, Math.max(0, (progress - s + ramp) / ramp)));
}
