import * as THREE from "three";

/** Shared look of the moonlit storm: sky, sea and rocks all read from here. */

/** Where the moon hangs: low and straight ahead of the flight path. */
export const MOON_DIR = new THREE.Vector3(0.08, 0.3, -1).normalize();
export const MOON_COLOR = new THREE.Color("#e8f0f5");

/** Sky overhead, and the haze band on the horizon everything melts into. */
export const ZENITH = new THREE.Color("#04080b");
export const HORIZON = new THREE.Color("#1a2830");

export const WATER_Y = -6;

/** Distance haze shared by the sea and the rocks (GLSL). */
export const HAZE_GLSL = /* glsl */ `
  vec3 applyHaze(vec3 col, vec3 haze, float d) {
    return mix(col, haze, smoothstep(30.0, 125.0, d) * 0.96);
  }
`;

/** Value noise and fbm (GLSL). */
export const NOISE_GLSL = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }
  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      s += vnoise(p) * a;
      p = p * 2.03 + vec2(17.1, 9.2);
      a *= 0.5;
    }
    return s;
  }
`;
