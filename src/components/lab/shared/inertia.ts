/**
 * Hand-written inertia (GSAP's Inertia plugin is not on npm): a throw whose
 * velocity decays exponentially, v(t) = v₀·e^(−friction·t), travels v₀/friction
 * in total before it stops.
 */

/** Where a throw from pos at velocity (units/s) comes to rest. */
export function projectedRest(pos: number, velocity: number, friction: number): number {
  return pos + velocity / friction;
}

/** The nearest multiple of step. */
export function snapTo(value: number, step: number): number {
  return Math.round(value / step) * step || 0;
}

/** The velocity left after dt seconds of decay. */
export function decay(velocity: number, friction: number, dt: number): number {
  return velocity * Math.exp(-friction * dt);
}
