import * as THREE from "three";
import { sceneY } from "./depth";

const band = THREE.MathUtils.smoothstep;

/* ---------------------------------------------------------------- */
/* Pressure (Approach): heavier movement between the deep stops.    */
/* ---------------------------------------------------------------- */

const DAMPING = 3;
/** The camera's easing rate at a station: 30 % slower from projects (5) to education (7). */
export function stationDamping(station: number): number {
  return station >= 5 && station <= 7 ? DAMPING * 0.7 : DAMPING;
}

/** The deep stop (5–7) the camera has just settled on, or null; `last` is the one already reported. */
export function arrivedAt(station: number, last: number | null): number | null {
  const k = Math.round(station);
  if (k < 5 || k > 7 || Math.abs(station - k) >= 0.02 || k === last) return null;
  return k;
}

/* ---------------------------------------------------------------- */
/* The seabed and the project lights on it.                         */
/* ---------------------------------------------------------------- */

export const FLOOR_Y = sceneY(-4000) - 2;

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number) {
  let s = 0, a = 0.5;
  for (let i = 0; i < 4; i++) {
    s += noise(x, y) * a;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.2;
    a *= 0.5;
  }
  return s;
}

/** Height of the rock floor at a world (x, z): rolling ridges with rubble on top, within ±3 of FLOOR_Y. */
export function floorHeight(x: number, z: number): number {
  return FLOOR_Y + (fbm(x * 0.06, z * 0.06) - 0.5) * 4.2 + (fbm(x * 0.22 + 40, z * 0.22) - 0.5) * 1.2;
}

/** Fixed, seeded (x, z) spots for the project lights, on the floor ahead of and below the projects stop. */
export function lightLayout(count: number): [number, number][] {
  let seed = 7;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: [number, number][] = [];
  while (out.length < count) {
    const p: [number, number] = [-14 + rand() * 28, -150 + rand() * 28];
    if (out.every(([x, z]) => Math.hypot(x - p[0], z - p[1]) >= 3.2)) out.push(p);
  }
  return out;
}

/* ---------------------------------------------------------------- */
/* Surfacing: the ascent from the seabed (7) to contact (8).        */
/* ---------------------------------------------------------------- */

/** How strongly bubbles stream past the camera: only on the way up from the seabed. */
export function bubbleAmount(station: number): number {
  return band(station, 7.02, 7.2) * (1 - band(station, 7.9, 7.99));
}

/** Sky brightness: 10 % brighter once surfaced at contact than at the top. */
export function skyLift(station: number): number {
  return 1 + 0.1 * band(station, 7.6, 8);
}
