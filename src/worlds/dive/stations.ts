export type Vec3 = [number, number, number];

/**
 * One camera stop per page section (same order as SECTION_IDS).
 * pos / look: camera position and look-at target in world space.
 */
export type Station = {
  pos: Vec3;
  look: Vec3;
};

export const stations: Station[] = [
  { pos: [0, 0, 9], look: [0, 0, 0] },
  { pos: [-7, 1.6, -16], look: [-2, 0, -28] },
  { pos: [6, -1, -40], look: [1.5, 0, -52] },
  { pos: [0, 3.5, -64], look: [0, 0, -76] },
  { pos: [-6, 0, -88], look: [-1.5, -1, -100] },
  { pos: [5, 2, -112], look: [0.5, 0, -124] },
  { pos: [-4, -1.5, -136], look: [0, 0, -148] },
  { pos: [4, 0.5, -160], look: [0, 0, -172] },
  { pos: [0, 0, -184], look: [0, 0, -196] },
];
