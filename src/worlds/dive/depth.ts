import { SECTION_IDS } from "../../lib/world";
import { DIVE_CHAPTERS } from "./chapters";
import { WATER_Y } from "./seaTheme";

/** Each station's depth in metres, in section order. */
const DEPTHS = SECTION_IDS.map((id) => DIVE_CHAPTERS[id].depth);
const LAST = DEPTHS.length - 1;
const SEABED = -4000;
const LOG_SEABED = Math.log10(1 - SEABED);

/** Depth (m, ≤ 0) for a fractional station index: linear between chapters, clamped to the path. */
export function depthAtStation(s: number): number {
  const t = Math.min(LAST, Math.max(0, s));
  const i = Math.min(LAST - 1, Math.floor(t));
  const f = t - i;
  return DEPTHS[i] + (DEPTHS[i + 1] - DEPTHS[i]) * f;
}

/** 0 at the surface, 1 at the seabed, on a log scale so the shallows get room. */
export function depthNorm(m: number): number {
  return Math.min(1, Math.log10(1 + Math.abs(Math.min(0, m))) / LOG_SEABED);
}

/** Scene height of the camera just under the surface (-5 m) and on the seabed. */
const BREAK_Y = WATER_Y - 1.5;
const FLOOR_Y = WATER_Y - 70;
const BREAK_NORM = depthNorm(-5);

/** Camera height in the scene for a depth: above the water at 0 m, then down through the layers. */
export function sceneY(m: number): number {
  if (m >= 0) return 0;
  const n = depthNorm(m);
  if (n <= BREAK_NORM) return (n / BREAK_NORM) * BREAK_Y;
  return BREAK_Y + ((n - BREAK_NORM) / (1 - BREAK_NORM)) * (FLOOR_Y - BREAK_Y);
}
