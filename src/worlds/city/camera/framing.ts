const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** How far the frame shifts in chapter 01, as fractions of the view: on wide screens, and on tall ones. */
const WIDE_X = -0.2;
const TALL_Y = 0.22;

/**
 * Chapter 01's framing: a view offset (fractions of the width and height, for
 * camera.setViewOffset) that puts the hero right of centre on wide screens and
 * in the top half on tall ones, so the copy has the other side to itself. It
 * eases out as the reader leaves the chapter and is gone by station 0.6.
 */
export function heroFraming(aspect: number, station: number): { x: number; y: number } {
  const k = 1 - smooth(0.05, 0.6, station);
  if (k <= 0) return { x: 0, y: 0 };
  const wide = clamp01((aspect - 0.9) / 0.4);
  const tall = clamp01((1.1 - aspect) / 0.4);
  return { x: WIDE_X * wide * k || 0, y: TALL_Y * tall * k || 0 };
}
