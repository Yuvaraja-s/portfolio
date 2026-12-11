/** Corridor speeds, in wall segments per second. */
export const SPEED = { cruise: 1, stopped: 0, rush: 4 } as const;

/** Wrap a segment's depth into (−depth, 0]: as one passes the camera it reappears at the far end. */
export function wrapZ(z: number, depth: number): number {
  return z - depth * Math.ceil(z / depth) || 0;
}

/** Ease current towards target: the gap shrinks by e^(−rate·dt) each step. */
export function approach(current: number, target: number, dt: number, rate = 4): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

/** Segments in the corridor and walls per segment. */
export const SEGMENTS = 7;
export const WALL_COUNT = 4;

/** The picture on `wall` of segment `seg` in lap `lap`: the list in order, wrapping ("" if empty). */
export function pictureFor(images: readonly string[], lap: number, seg: number, wall: number): string {
  const n = images.length;
  if (!n) return "";
  return images[((((lap * SEGMENTS + seg) * WALL_COUNT + wall) % n) + n) % n];
}
