import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { world } from "../../lib/world";
import { HAZE_GLSL, HORIZON, MOON_COLOR, MOON_DIR, NOISE_GLSL, OUTPUT_GLSL, WATER_Y } from "./seaTheme";
import { grade } from "./waterGrade";

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function hash3(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Smooth 3D value noise in 0..1. */
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
    w
  );
}

function fbm3(x: number, y: number, z: number) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < 4; i++) {
    s += noise3(x * f, y * f, z * f) * a;
    f *= 2.07;
    a *= 0.5;
  }
  return s;
}

type Stack = { x: number; z: number; h: number; r: number; lean: number; seed: number };

/** Big rocks along both sides of the flight path, plus one far landmark ahead. */
function layout(): Stack[] {
  const out: Stack[] = [];
  let i = 0;
  for (let z = 4; z > -236; z -= 26, i++) {
    const side = i % 2 === 0 ? -1 : 1;
    out.push({
      x: side * (38 + hash(i, 1) * 16),
      z: z - hash(i, 2) * 10,
      h: 16 + hash(i, 3) * 16,
      r: 9 + hash(i, 4) * 6,
      lean: side * (0.25 + hash(i, 5) * 0.25),
      seed: i + 1,
    });
  }
  // The landmark: a huge slanted slab off to the right, like the rock in the photo.
  out.push({ x: 58, z: -95, h: 38, r: 22, lean: 0.55, seed: 99 });
  return out;
}

/**
 * One sea stack: a sphere pulled into a massive, slanted slab (a steep face on
 * one side, a long ridge on the other) and roughened with layered noise, so
 * it reads as one heavy weathered rock rather than separate shards.
 */
function stackGeometry(s: Stack, detail: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const o = s.seed * 7.3;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const t = (v.y + 1) / 2; // 0 at the base, 1 at the top
    // Big shape: wide base narrowing to a ridge, the ridge pushed to one side.
    const taper = 1 - Math.pow(t, 1.6) * 0.78;
    let x = v.x * s.r * 1.5 * taper + t * t * s.lean * s.r * 1.4;
    let z = v.z * s.r * 0.75 * taper;
    let y = (t * s.h) - s.h * 0.18;
    // Weathering: large lumps, then cracks and ledges.
    const n = fbm3(v.x * 1.6 + o, v.y * 2.2, v.z * 1.6 - o);
    const ledges = Math.abs(Math.sin(y * 0.9 + n * 6)) * 0.35;
    const push = (n - 0.5) * s.r * 0.55 + ledges;
    const len = Math.hypot(v.x, v.z) || 1;
    x += (v.x / len) * push;
    z += (v.z / len) * push;
    y += (noise3(v.x * 3 + o, v.y * 3, v.z * 3) - 0.5) * s.h * 0.08;
    p.setXYZ(i, x, y, z);
  }
  g.rotateY(hash(s.seed, 9) * Math.PI * 0.6 - 0.3);
  g.translate(s.x, WATER_Y - 3, s.z);
  g.computeVertexNormals();
  return g;
}

const vertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHaze;
  uniform float uWater;
  uniform vec3 uUnderCol;
  uniform float uUnder;
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${NOISE_GLSL}
  ${HAZE_GLSL}
  void main() {
    vec3 v = normalize(cameraPosition - vWorld);
    // Bump the smooth normal with fine grain so the surface reads as rough stone.
    float g0 = fbm(vWorld.xy * 0.6 + vWorld.z * 0.3);
    float gx = fbm((vWorld.xy + vec2(0.2, 0.0)) * 0.6 + vWorld.z * 0.3);
    float gy = fbm((vWorld.xy + vec2(0.0, 0.2)) * 0.6 + vWorld.z * 0.3);
    vec3 n = normalize(vNormal + vec3(g0 - gx, g0 - gy, 0.0) * 2.5);

    // Near-black rock, lit only faintly by the moon: mostly a silhouette.
    float diff = max(dot(n, uMoon), 0.0);
    float tone = 0.75 + 0.5 * fbm(vWorld.xz * 0.15 + vWorld.y * 0.08);
    vec3 col = vec3(0.03, 0.034, 0.042) * tone + vec3(0.1, 0.11, 0.13) * pow(diff, 2.0) * tone;

    // Wet streaks running down the faces, catching the moon.
    float streak = smoothstep(0.62, 0.8, fbm(vec2(vWorld.x * 0.9 + vWorld.z * 0.9, vWorld.y * 0.08)));
    vec3 r = reflect(-v, n);
    float glint = pow(max(dot(r, uMoon), 0.0), 18.0);
    col += vec3(0.6, 0.64, 0.7) * glint * (0.06 + streak * 0.25);

    // Faint cold rim against the sky.
    col += vec3(0.12, 0.13, 0.16) * pow(1.0 - max(dot(n, v), 0.0), 4.0) * 0.4;

    // Spray-damp foot just above the waterline.
    col += vec3(0.045, 0.05, 0.06) * smoothstep(3.0, 0.0, vWorld.y - uWater);

    col = applyHaze(col, uHaze, distance(cameraPosition, vWorld));
    col = mix(col, uUnderCol, uUnder); // lost in the water once the camera is under
    ${OUTPUT_GLSL}
  }
`;

/** Massive black sea stacks rising out of the storm along the flight path. */
export default function SeaStacks({ compact = false }: { compact?: boolean }) {
  const geometry = useMemo(() => {
    const detail = compact ? 3 : 4;
    const geos = layout().map((s) => stackGeometry(s, detail));
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    return merged;
  }, [compact]);

  const uniforms = useMemo(
    () => ({
      uMoon: { value: MOON_DIR },
      uMoonColor: { value: MOON_COLOR },
      uHaze: { value: HORIZON },
      uWater: { value: WATER_Y },
      uUnderCol: { value: new THREE.Color() },
      uUnder: { value: 0 },
    }),
    []
  );

  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!mesh.current) return;
    mesh.current.visible = world.under < 1;
    uniforms.uUnderCol.value.copy(grade.display);
    uniforms.uUnder.value = world.under;
  });

  return (
    <mesh ref={mesh} geometry={geometry}>
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
    </mesh>
  );
}
