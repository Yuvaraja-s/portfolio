import * as THREE from "three";

/**
 * The crumple shader. A plane is laid out from its uv (position is ignored):
 * ridged-noise folds lift and pinch it, and as uCrumple goes 0 → 1 the sheet
 * is drawn round a sphere of radius 0.5 into a paper ball. Even flat, a
 * 0.06 residual fold keeps faint creases. Normals come from finite
 * differences of the displaced surface, so the creases catch the light.
 */
const vertex = /* glsl */ `
uniform float uCrumple;
uniform float uSeed;
uniform vec2 uSize;
uniform float uStep;
varying vec2 vUv;
varying vec3 vN;
varying float vCrease;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// Ridged fbm: the ridges are the creases.
float ridged(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(noise(p) * 2.0 - 1.0);
    s += a * n * n;
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}

vec3 shape(vec2 uv, out float crease) {
  float fold = mix(0.06, 1.0, uCrumple);
  vec2 q = uv * vec2(uSize.x / uSize.y, 1.0) * 3.2 + uSeed * 13.7;
  crease = ridged(q);
  float lift = (crease - 0.42) * 0.24 * fold;
  // Folding pulls the sheet in on itself a little.
  vec2 pinch = vec2(noise(q * 1.7 + 3.1), noise(q * 1.7 - 5.3)) - 0.5;
  vec3 sheet = vec3((uv - 0.5) * uSize * (1.0 - 0.18 * uCrumple) + pinch * 0.12 * fold, lift);
  float lon = (uv.x - 0.5) * 6.2831853;
  float lat = (uv.y - 0.5) * 3.1415926;
  vec3 ball = vec3(sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat)) * 0.5 * (1.0 + (crease - 0.42) * 0.5);
  float t = smoothstep(0.12, 1.0, uCrumple);
  return mix(sheet, ball, t);
}

void main() {
  float c0, c1, c2;
  vec3 p = shape(uv, c0);
  vec3 px = shape(uv + vec2(uStep, 0.0), c1);
  vec3 py = shape(uv + vec2(0.0, uStep), c2);
  vec3 n = normalize(cross(px - p, py - p));
  vUv = uv;
  vCrease = c0;
  vN = normalize(normalMatrix * n);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const fragment = /* glsl */ `
uniform sampler2D map;
uniform float uCrumple;
varying vec2 vUv;
varying vec3 vN;
varying float vCrease;

void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 L = normalize(vec3(-0.45, 0.6, 0.75));
  float diff = max(dot(n, L), 0.0);
  float shade = 0.4 + 0.6 * diff;
  // Valleys between creases sit in shadow, more so the tighter the ball.
  float valley = smoothstep(0.5, 0.18, vCrease);
  shade *= 1.0 - valley * mix(0.1, 0.3, uCrumple);
  // Smoothed out, the picture reads true: only the faint creases are left in the light.
  shade = mix(shade, 1.0, (1.0 - uCrumple) * 0.55);
  vec3 paper = vec3(0.82, 0.83, 0.85);
  vec3 base = gl_FrontFacing ? texture2D(map, vUv).rgb : paper;
  float sheen = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 24.0) * 0.16;
  gl_FragColor = vec4(base * shade + sheen, 1.0);
  #include <colorspace_fragment>
}
`;

/** A crumple material for one sheet: uCrumple 0 (flat, faint creases) … 1 (a paper ball). */
export function createCrumpleMaterial(map: THREE.Texture, opts: { size?: [number, number]; seed?: number; segments?: number } = {}): THREE.ShaderMaterial {
  const [w, h] = opts.size ?? [1.6, 0.9];
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      uCrumple: { value: 1 },
      uSeed: { value: opts.seed ?? 0 },
      uSize: { value: new THREE.Vector2(w, h) },
      uStep: { value: 1 / (opts.segments ?? 64) },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: THREE.DoubleSide,
  });
}
