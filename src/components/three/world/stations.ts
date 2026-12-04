export type Vec3 = [number, number, number];

/**
 * One camera stop per page section (same order as SECTION_IDS).
 *
 * - pos / look: camera position and look-at target in world space
 * - word: the massive 3D word parked behind that section
 * - core: where the morphing particle core sits, relative to the camera
 *         (x right, y up, z forward-negative), plus its scale
 * - shape: which particle formation the core morphs into here
 */
export type Station = {
  pos: Vec3;
  look: Vec3;
  word: string;
  edge: string;
  core: Vec3;
  coreScale: number;
  shape: number;
};

export const SHAPES = ["sphere", "knot", "cube", "stack", "helix", "galaxy"] as const;

export const stations: Station[] = [
  { pos: [0, 0, 9], look: [0, 0, 0], word: "DEVELOPER", edge: "#e4123a", core: [2.7, -0.1, -7], coreScale: 1.15, shape: 0 },
  { pos: [-7, 1.6, -16], look: [-2, 0, -28], word: "ORIGIN", edge: "#1f6fff", core: [-3.3, 0.3, -8], coreScale: 0.85, shape: 1 },
  { pos: [6, -1, -40], look: [1.5, 0, -52], word: "SERVICES", edge: "#4de3ff", core: [3.5, 0.2, -8.5], coreScale: 0.85, shape: 2 },
  { pos: [0, 3.5, -64], look: [0, 0, -76], word: "STACK", edge: "#a35bff", core: [-3.8, 1.4, -10], coreScale: 0.7, shape: 3 },
  { pos: [-6, 0, -88], look: [-1.5, -1, -100], word: "MISSIONS", edge: "#e4123a", core: [-3.4, -0.2, -8], coreScale: 0.85, shape: 4 },
  { pos: [5, 2, -112], look: [0.5, 0, -124], word: "WORK", edge: "#2fd38a", core: [3.7, 0.6, -9], coreScale: 0.85, shape: 5 },
  { pos: [-4, -1.5, -136], look: [0, 0, -148], word: "PRINCIPLES", edge: "#ff8a3d", core: [-3.3, 0, -8], coreScale: 0.85, shape: 2 },
  { pos: [4, 0.5, -160], look: [0, 0, -172], word: "TRAINING", edge: "#1f6fff", core: [3.3, 0, -8], coreScale: 0.85, shape: 1 },
  { pos: [0, 0, -184], look: [0, 0, -196], word: "CONTACT", edge: "#e4123a", core: [0, 0.2, -7.5], coreScale: 1.1, shape: 0 },
];
