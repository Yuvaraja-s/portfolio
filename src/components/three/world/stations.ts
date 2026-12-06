export type Vec3 = [number, number, number];

export type City = { name: string; lat: number; lon: number };

/**
 * One camera stop per page section (same order as SECTION_IDS).
 *
 * - pos / look: camera position and look-at target in world space
 * - city: where the round-the-world trip stops for this section
 * - core: where the globe sits, relative to the camera
 *         (x right, y up, z forward-negative), plus its scale
 */
export type Station = {
  pos: Vec3;
  look: Vec3;
  city: City;
  core: Vec3;
  coreScale: number;
};

const HOME: City = { name: "Coimbatore", lat: 11.02, lon: 76.96 };

export const stations: Station[] = [
  { pos: [0, 0, 9], look: [0, 0, 0], city: HOME, core: [2.9, -0.2, -7.4], coreScale: 1.2 },
  { pos: [-7, 1.6, -16], look: [-2, 0, -28], city: { name: "Dubai", lat: 25.2, lon: 55.27 }, core: [-3.4, 0.2, -8.5], coreScale: 0.95 },
  { pos: [6, -1, -40], look: [1.5, 0, -52], city: { name: "Paris", lat: 48.86, lon: 2.35 }, core: [3.6, 0.2, -8.8], coreScale: 0.95 },
  { pos: [0, 3.5, -64], look: [0, 0, -76], city: { name: "London", lat: 51.51, lon: -0.13 }, core: [-3.9, 1.3, -10], coreScale: 0.8 },
  { pos: [-6, 0, -88], look: [-1.5, -1, -100], city: { name: "New York", lat: 40.71, lon: -74.0 }, core: [-3.5, -0.2, -8.5], coreScale: 0.95 },
  { pos: [5, 2, -112], look: [0.5, 0, -124], city: { name: "San Francisco", lat: 37.77, lon: -122.42 }, core: [3.8, 0.5, -9.2], coreScale: 0.95 },
  { pos: [-4, -1.5, -136], look: [0, 0, -148], city: { name: "Tokyo", lat: 35.68, lon: 139.69 }, core: [-3.4, 0, -8.5], coreScale: 0.95 },
  { pos: [4, 0.5, -160], look: [0, 0, -172], city: { name: "Singapore", lat: 1.35, lon: 103.82 }, core: [3.4, 0, -8.5], coreScale: 0.95 },
  { pos: [0, 0, -184], look: [0, 0, -196], city: HOME, core: [0, 0.1, -7.8], coreScale: 1.15 },
];
