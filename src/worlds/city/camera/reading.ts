const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * How much the visitor is reading, from the camera station: 1 while parked
 * on a content section (the station holds at a whole number), easing to 0
 * mid-flight between two, and 0 in the hero. The world calms its brightest
 * effects and the HUD steps aside while it is up.
 */
export function readingAt(station: number): number {
  const nearest = Math.round(station);
  if (nearest < 1) return 0;
  return 1 - smoothstep(0.08, 0.3, Math.abs(station - nearest));
}
