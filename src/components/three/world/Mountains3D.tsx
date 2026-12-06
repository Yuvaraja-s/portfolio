import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";

/* ------------------------------------------------------------------ */
/* Terrain height: a valley along the flight path, ridged peaks beside */
/* ------------------------------------------------------------------ */

const FLOOR_Y = -9;
const PEAK = 24;
const Z_CENTER = -90;
const LENGTH = 320;
const WIDTH = 240;

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Ridged multi-octave noise in 0..1: sharp crests, soft valleys. */
function ridged(x: number, y: number) {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < 5; i++) {
    const n = 1 - Math.abs(valueNoise(x * freq, y * freq) * 2 - 1);
    sum += n * n * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm;
}

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Height above FLOOR_Y at world (x, z). */
export function terrainHeight(x: number, z: number) {
  const valley = smoothstep(9, 46, Math.abs(x));
  const peaks = ridged(x * 0.035 + 11.3, z * 0.035 - 4.7);
  const rolling = valueNoise(x * 0.08, z * 0.08) * 1.2;
  return valley * (PEAK * peaks + 4) + rolling;
}

const C_LOW = new THREE.Color("#081330");
const C_MID = new THREE.Color("#182c63");
const C_ROCK = new THREE.Color("#2a3f7a");
const C_SNOW = new THREE.Color("#c9defc");

/* ------------------------------------------------------------------ */
/* Lights: hill-station windows and peak beacons                       */
/* ------------------------------------------------------------------ */

const lightVertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute float aBlink;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPx;
  uniform float uWarp;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;
    float flicker = 0.7 + 0.3 * sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 40.0);
    // Beacons blink on a slow beat; windows just flicker.
    float beat = step(0.82, fract(uTime * 0.45 + aSeed));
    float on = mix(flicker, 0.15 + beat * 1.4, aBlink);
    gl_PointSize = clamp(aSize * uPx * (34.0 / depth) * (1.0 + uWarp * 0.4), 1.0, 14.0 * uPx);
    vColor = aColor;
    vAlpha = on * smoothstep(110.0, 30.0, depth) * smoothstep(1.0, 4.0, depth);
  }
`;

const lightFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float core = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, core * core * vAlpha);
  }
`;

const WARM = new THREE.Color("#ffd99a");
const RED = new THREE.Color("#ff2a4f");
const CYAN = new THREE.Color("#4de3ff");

function buildLights(compact: boolean) {
  const pos: number[] = [];
  const size: number[] = [];
  const seed: number[] = [];
  const blink: number[] = [];
  const color: number[] = [];

  // Hill stations: clusters of windows on the lower slopes either side.
  const clusters = compact ? 18 : 30;
  for (let i = 0; i < clusters; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const cz = 20 - (i / clusters) * (LENGTH - 40) - hash(i, 3) * 8;
    const cx = side * (17 + hash(i, 7) * 14);
    const count = 5 + Math.floor(hash(i, 9) * 7);
    for (let j = 0; j < count; j++) {
      const x = cx + (hash(i * 31 + j, 1) - 0.5) * 4;
      const z = cz + (hash(i * 31 + j, 2) - 0.5) * 4;
      pos.push(x, FLOOR_Y + terrainHeight(x, z) + 0.25, z);
      size.push(1.6 + hash(i, j) * 1.2);
      seed.push(hash(j, i * 5));
      blink.push(0);
      color.push(WARM.r, WARM.g, WARM.b);
    }
  }

  // High stations: a beacon on the tallest peak of each stretch of range.
  const stretch = 22;
  for (let z0 = 15; z0 > 15 - LENGTH + stretch; z0 -= stretch) {
    for (const side of [-1, 1]) {
      let best = { x: 0, z: 0, h: -1 };
      for (let k = 0; k < 60; k++) {
        const x = side * (26 + hash(z0, k) * 50);
        const z = z0 - hash(k, z0) * stretch;
        const h = terrainHeight(x, z);
        if (h > best.h) best = { x, z, h };
      }
      const c = (z0 / stretch) % 3 === 0 ? CYAN : RED;
      pos.push(best.x, FLOOR_Y + best.h + 0.8, best.z);
      size.push(3.4);
      seed.push(hash(best.x, best.z));
      blink.push(1);
      color.push(c.r, c.g, c.b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 1));
  geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
  geo.setAttribute("aBlink", new THREE.Float32BufferAttribute(blink, 1));
  geo.setAttribute("aColor", new THREE.Float32BufferAttribute(color, 3));
  return geo;
}

/**
 * A midnight mountain valley the camera flies through: faceted ridges with
 * snow on the high peaks, fading into the navy haze, with hill-station lights
 * on the slopes and blinking beacons on the high stations.
 */
export default function Mountains3D({ compact = false }: { compact?: boolean }) {
  const dpr = useThree((s) => s.viewport.dpr);

  const terrain = useMemo(() => {
    const seg = compact ? [90, 120] : [170, 230];
    const geo = new THREE.PlaneGeometry(WIDTH, LENGTH, seg[0], seg[1]);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i) + Z_CENTER;
      const h = terrainHeight(x, z);
      p.setY(i, h);
      const t = h / (PEAK + 4);
      c.copy(C_LOW).lerp(C_MID, smoothstep(0.05, 0.4, t)).lerp(C_ROCK, smoothstep(0.4, 0.62, t));
      c.lerp(C_SNOW, smoothstep(0.66, 0.8, t) * (0.65 + 0.35 * hash(i, 1)));
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [compact]);

  const lights = useMemo(() => buildLights(compact), [compact]);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uPx: { value: 1 }, uWarp: { value: 0 } }),
    []
  );

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uPx.value = dpr;
    uniforms.uWarp.value = world.warp;
  });

  return (
    <group>
      <mesh geometry={terrain} position={[0, FLOOR_Y, Z_CENTER]}>
        <meshStandardMaterial vertexColors flatShading roughness={0.95} metalness={0} envMapIntensity={0.35} />
      </mesh>
      <points geometry={lights} frustumCulled={false}>
        <shaderMaterial
          vertexShader={lightVertex}
          fragmentShader={lightFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
