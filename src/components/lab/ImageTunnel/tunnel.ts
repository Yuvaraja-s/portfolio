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
