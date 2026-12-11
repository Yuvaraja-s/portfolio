/** Seconds per lightning slot: at most one double strike per slot. */
const SLOT = 6;
/** A strike's whole envelope lasts this long (≤ 0.6 s). */
const SPAN = 0.5;

/** Integer hash → [0, 1). */
function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** One double strike, x seconds in: a flash that holds 60 ms, then a brighter second one 0.2 s later. */
function envelope(x: number): number {
  if (x < 0 || x >= SPAN) return 0;
  const first = x < 0.02 ? x / 0.02 : x < 0.08 ? 1 : Math.exp(-(x - 0.08) / 0.05);
  const second = x < 0.2 ? 0 : x < 0.22 ? ((x - 0.2) / 0.02) * 0.97 : x < 0.28 ? 0.97 : 0.97 * Math.exp(-(x - 0.28) / 0.07);
  return Math.max(first, second);
}

/**
 * Lightning brightness (0–1) at time t for a storm level 0–1. Time is cut
 * into 6 s slots; each slot strikes with probability `storm`, at a seeded
 * moment, with a seeded strength that grows with the storm. No storm, no
 * lightning; the same inputs always give the same flash.
 */
export function lightningAt(t: number, storm: number, seed: number): number {
  if (storm <= 0) return 0;
  const k = Math.floor(t / SLOT);
  if (hash(seed, k * 3) >= storm) return 0;
  const at = k * SLOT + hash(seed, k * 3 + 1) * (SLOT - SPAN - 0.1);
  const strength = (0.6 + 0.4 * Math.min(1, storm)) * (0.92 + 0.08 * hash(seed, k * 3 + 2));
  return Math.min(1, strength * envelope(t - at));
}
