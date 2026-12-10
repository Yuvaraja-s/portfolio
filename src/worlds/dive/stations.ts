import { SECTION_IDS } from "../../lib/world";
import { DIVE_CHAPTERS } from "./chapters";
import { sceneY } from "./depth";

export type Vec3 = [number, number, number];

/**
 * One camera stop per page section (same order as SECTION_IDS).
 * pos / look: camera position and look-at target in world space.
 */
export type Station = { pos: Vec3; look: Vec3 };

/** Sideways drift per section, so the dive never runs in a straight line. */
const DRIFT = [0, -3, 3, -2, 2.5, 0, -2.5, 1.5, 0];
/**
 * Where each stop looks, relative to the camera: up at the surface near the
 * top (at the break steeply enough, ~23°, to see Snell's window and the moon
 * through it), down at the floor near the end (at projects, down at the
 * project lights).
 */
const LOOK_UP = [0, 5, 1.2, 0, -0.4, -2.2, -0.8, -2.2, -0.2];
const STEP_Z = 24;

export const stations: Station[] = SECTION_IDS.map((id, i) => {
  const y = i === 0 ? 0 : i === SECTION_IDS.length - 1 ? 0.6 : sceneY(DIVE_CHAPTERS[id].depth);
  const z = 9 - i * STEP_Z - (i > 0 ? 1 : 0);
  return {
    pos: [DRIFT[i], y, z],
    look: [DRIFT[i] * 0.4, y + LOOK_UP[i], z - 12],
  };
});
