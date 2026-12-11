/**
 * How strongly the hero senses the pointer: 1 on the hero, falling with the
 * square of the remaining distance to 0 at `radius` and beyond (all in NDC).
 */
export function senseFrom(p: { x: number; y: number }, hero: { x: number; y: number }, radius: number): number {
  const k = Math.min(1, Math.max(0, 1 - Math.hypot(p.x - hero.x, p.y - hero.y) / radius));
  return k * k;
}

/** Eases a value toward its target by `rate` of the gap per 60 Hz frame, at any frame rate. */
export function easeToward(value: number, target: number, rate: number, dt: number): number {
  return value + (target - value) * (1 - Math.pow(1 - rate, dt * 60));
}

/** The most the camera shakes, at full sense: 0.4°. */
export const SENSE_SHAKE = (0.4 * Math.PI) / 180;

/**
 * The camera's shake at time `t` (s): a pitch and a yaw, in radians, whose
 * combined tilt never passes SENSE_SHAKE × sense. Two unrelated frequencies
 * so it trembles rather than circles.
 */
export function senseShake(sense: number, t: number): [number, number] {
  if (sense <= 0) return [0, 0];
  const a = SENSE_SHAKE * Math.min(1, sense);
  const x = Math.sin(t * 37.1) * 0.6 + Math.sin(t * 61.7) * 0.4;
  const y = Math.sin(t * 29.3 + 1.3) * 0.6 + Math.sin(t * 53.9 + 0.4) * 0.4;
  const m = Math.hypot(x, y);
  const k = m > 1 ? a / m : a; // each sum is within ±1; clamp their combined length to 1
  return [x * k, y * k];
}

/** Whether the HUD shows the sense alert: on above 0.6, off below 0.5. */
export function senseAlert(sense: number, on: boolean): boolean {
  return on ? sense >= 0.5 : sense > 0.6;
}
