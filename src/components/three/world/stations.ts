export type Vec3 = [number, number, number];

/** A stop on the trip: airport code and time zone feed the flight readout. */
export type City = { name: string; code: string; tz: string; lat: number; lon: number };

/**
 * One camera stop per page section (same order as SECTION_IDS).
 *
 * - pos / look: camera position and look-at target in world space
 * - city: where the round-the-world trip stops for this section
 * - word: the massive 3D word parked behind that section
 * - edge: that word's glowing edge colour (one of the site accents)
 * - core: where the big particle icon sits, relative to the camera
 *         (x right, y up, z forward-negative), plus its scale
 * - shape: which icon the particles morph into here
 */
export type Station = {
  pos: Vec3;
  look: Vec3;
  city: City;
  word: string;
  edge: string;
  core: Vec3;
  coreScale: number;
  shape: number;
};

export const SHAPES = ["code", "atom", "braces", "stack", "terminal", "git"] as const;

// The site's own accents: gold, champagne and bronze.
const GOLD = "#e63027";
const CHAMPAGNE = "#f5f1e8"; // giant words: cream, as faded yellow over black reads olive
const BRONZE = "#f5f1e8"; // cream: orange left the palette

const HOME: City = { name: "Coimbatore", code: "CJB", tz: "Asia/Kolkata", lat: 11.02, lon: 76.96 };

export const stations: Station[] = [
  { pos: [0, 0, 9], look: [0, 0, 0], city: HOME, word: "DEVELOPER", edge: CHAMPAGNE, core: [2.7, -0.1, -7], coreScale: 1.15, shape: 0 },
  { pos: [-7, 1.6, -16], look: [-2, 0, -28], city: { name: "Dubai", code: "DXB", tz: "Asia/Dubai", lat: 25.2, lon: 55.27 }, word: "ORIGIN", edge: GOLD, core: [-3.3, 0.3, -8], coreScale: 0.85, shape: 1 },
  { pos: [6, -1, -40], look: [1.5, 0, -52], city: { name: "Paris", code: "CDG", tz: "Europe/Paris", lat: 48.86, lon: 2.35 }, word: "SERVICES", edge: BRONZE, core: [3.5, 0.2, -8.5], coreScale: 0.85, shape: 2 },
  { pos: [0, 3.5, -64], look: [0, 0, -76], city: { name: "London", code: "LHR", tz: "Europe/London", lat: 51.51, lon: -0.13 }, word: "STACK", edge: CHAMPAGNE, core: [-3.8, 1.4, -10], coreScale: 0.7, shape: 3 },
  { pos: [-6, 0, -88], look: [-1.5, -1, -100], city: { name: "New York", code: "JFK", tz: "America/New_York", lat: 40.71, lon: -74.0 }, word: "MISSIONS", edge: GOLD, core: [-3.4, -0.2, -8], coreScale: 0.85, shape: 4 },
  { pos: [5, 2, -112], look: [0.5, 0, -124], city: { name: "San Francisco", code: "SFO", tz: "America/Los_Angeles", lat: 37.77, lon: -122.42 }, word: "WORK", edge: BRONZE, core: [3.7, 0.6, -9], coreScale: 0.85, shape: 5 },
  { pos: [-4, -1.5, -136], look: [0, 0, -148], city: { name: "Tokyo", code: "HND", tz: "Asia/Tokyo", lat: 35.68, lon: 139.69 }, word: "PRINCIPLES", edge: GOLD, core: [-3.3, 0, -8], coreScale: 0.85, shape: 2 },
  { pos: [4, 0.5, -160], look: [0, 0, -172], city: { name: "Singapore", code: "SIN", tz: "Asia/Singapore", lat: 1.35, lon: 103.82 }, word: "TRAINING", edge: CHAMPAGNE, core: [3.3, 0, -8], coreScale: 0.85, shape: 1 },
  { pos: [0, 0, -184], look: [0, 0, -196], city: HOME, word: "CONTACT", edge: BRONZE, core: [3.4, 0.6, -8.5], coreScale: 0.9, shape: 0 },
];
