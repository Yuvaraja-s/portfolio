import * as THREE from "three";

/**
 * Water colour by depth (depthNorm, 0 surface → 1 seabed), sRGB stops. Placed
 * on the log depth scale: services (−40 m) sits near 0.45, the stack (−200 m)
 * near 0.64, the deep (−1,500 m) near 0.88.
 */
const STOPS: [number, THREE.Color][] = [
  [0, new THREE.Color("#1b2a38")],
  [0.5, new THREE.Color("#0d1a26")],
  [0.75, new THREE.Color("#060b12")],
  [1, new THREE.Color("#020305")],
];

/** Fog and background colour of the water at a depth, written into `out`. */
export function waterColor(norm: number, out: THREE.Color): THREE.Color {
  const n = Math.min(1, Math.max(0, norm));
  for (let i = 1; i < STOPS.length; i++) {
    const [b, cb] = STOPS[i];
    if (n <= b) {
      const [a, ca] = STOPS[i - 1];
      return out.copy(ca).lerp(cb, (n - a) / (b - a));
    }
  }
  return out.copy(STOPS[STOPS.length - 1][1]);
}

/** How strongly an effect shows over a band of depth: 0 → 1 between a and b. */
export const band = (n: number, a: number, b: number) => THREE.MathUtils.smoothstep(n, a, b);

/**
 * The grade this frame, written once by DiveWorld's WaterGrade before the
 * effects draw. `display` is the water colour in display (sRGB) values, for
 * the sea shaders that do their maths that way (see seaTheme).
 */
export const grade = {
  norm: 0,
  under: 0,
  water: new THREE.Color("#1b2a38"),
  display: new THREE.Color(),
};
