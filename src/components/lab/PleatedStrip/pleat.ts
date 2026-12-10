/**
 * How far the pleats between posters open, in radians, for a scroll speed in
 * px/s: closed at rest, opening quickly with speed and easing towards `max`.
 */
export function pleatAngle(velocity: number, max = 1.2): number {
  return max * (1 - Math.exp(-Math.abs(velocity) / 900));
}
