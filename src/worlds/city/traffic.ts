import type { Tower } from "./skyline";

/**
 * Where along a looping lane something is at time `t`: `offset + speed·t`
 * wrapped into [0, length). Negative speeds run the other way. The traffic
 * shader does the same sum on the GPU; helicopters use it round their loops.
 */
export function laneT(t: number, speed: number, length: number, offset: number): number {
  const v = (((offset + speed * t) % length) + length) % length;
  return v < length ? v : 0; // (−ε + length) can round up to length itself
}

/** A helicopter's circuit: centre, radius (m), airspeed (m/s, sign = direction) and start. */
export type HeliLoop = { cx: number; cz: number; r: number; speed: number; offset: number; searchlight: boolean };

/**
 * Two slow circuits west of the hero's roof, out where the towers are low, so
 * they sit in frame: the searchlight one behind the hero at the roof chapters
 * and in the intro, the other over the fly-in and the final pull-back.
 */
export const HELI_LOOPS: HeliLoop[] = [
  { cx: -340, cz: -40, r: 110, speed: 14, offset: 0, searchlight: true },
  { cx: -300, cz: -300, r: 140, speed: -16, offset: 500, searchlight: false },
];

/** Cruise height for a loop: 25 m above the tallest tower under its path (with a tower's half-diagonal + 15 m either side). */
export function flightLevel(towers: Tower[], loop: HeliLoop): number {
  let top = 0;
  for (const t of towers) {
    const gap = Math.abs(Math.hypot(t.x - loop.cx, t.z - loop.cz) - loop.r);
    if (gap < Math.hypot(t.w, t.d) / 2 + 15) top = Math.max(top, t.h);
  }
  return top + 25;
}
