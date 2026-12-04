import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";
import { stations } from "./stations";

/* ------------------------------------------------------------------ */
/* Shape samplers. Each returns `count` points around the origin, ~r=1.6 */
/* ------------------------------------------------------------------ */

function sphere(count: number) {
  const out = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const shell = 1.6 + (Math.random() - 0.5) * 0.08;
    out.set([Math.cos(th) * r * shell, y * shell, Math.sin(th) * r * shell], i * 3);
  }
  return out;
}

function knot(count: number) {
  const out = new Float32Array(count * 3);
  const p = 2;
  const q = 3;
  for (let i = 0; i < count; i++) {
    const u = (i / count) * Math.PI * 2 * p;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    const quOverP = (q / p) * u;
    const cs = Math.cos(quOverP);
    const R = 1.05;
    const x = R * (2 + cs) * 0.5 * cu;
    const y = R * (2 + cs) * 0.5 * su;
    const z = R * Math.sin(quOverP) * 0.5;
    const a = Math.random() * Math.PI * 2;
    const tube = 0.18 + Math.random() * 0.06;
    out.set([x + Math.cos(a) * tube, y + Math.sin(a) * tube, z + Math.cos(a * 1.3) * tube], i * 3);
  }
  return out;
}

function cube(count: number) {
  const out = new Float32Array(count * 3);
  const s = 1.25;
  for (let i = 0; i < count; i++) {
    const face = i % 6;
    const u = (Math.random() * 2 - 1) * s;
    const v = (Math.random() * 2 - 1) * s;
    const w = face % 2 === 0 ? s : -s;
    const p = face < 2 ? [w, u, v] : face < 4 ? [u, w, v] : [u, v, w];
    out.set(p, i * 3);
  }
  return out;
}

/** Stacked hexagonal rings, echoing the Stack Lab engine. */
function stack(count: number) {
  const out = new Float32Array(count * 3);
  const layers = 6;
  for (let i = 0; i < count; i++) {
    const layer = i % layers;
    const y = -1.5 + (layer / (layers - 1)) * 3;
    const side = Math.floor(Math.random() * 6);
    const f = Math.random();
    const a1 = (side / 6) * Math.PI * 2;
    const a2 = ((side + 1) / 6) * Math.PI * 2;
    const r = 1.5 - layer * 0.08;
    const x = THREE.MathUtils.lerp(Math.cos(a1), Math.cos(a2), f) * r;
    const z = THREE.MathUtils.lerp(Math.sin(a1), Math.sin(a2), f) * r;
    out.set([x, y + (Math.random() - 0.5) * 0.18, z], i * 3);
  }
  return out;
}

function helix(count: number) {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const t = Math.random();
    const y = (t - 0.5) * 3.6;
    const a = t * Math.PI * 6;
    const strand = i % 3;
    if (strand < 2) {
      const off = strand === 0 ? 0 : Math.PI;
      out.set([Math.cos(a + off) * 0.95, y, Math.sin(a + off) * 0.95], i * 3);
    } else {
      // rungs between the two strands
      const k = Math.random() * 2 - 1;
      out.set([Math.cos(a) * 0.95 * k, y, Math.sin(a) * 0.95 * k], i * 3);
    }
  }
  return out;
}

function galaxy(count: number) {
  const out = new Float32Array(count * 3);
  const arms = 3;
  for (let i = 0; i < count; i++) {
    const r = Math.pow(Math.random(), 1.4) * 2.3;
    const arm = ((i % arms) / arms) * Math.PI * 2;
    const spin = r * 1.9;
    const jitter = (Math.random() - 0.5) * 0.35 * (1 - r / 2.6);
    const a = arm + spin;
    out.set([Math.cos(a) * r + jitter, (Math.random() - 0.5) * 0.2, Math.sin(a) * r + jitter], i * 3);
  }
  // tilt toward the camera
  const m = new THREE.Matrix4().makeRotationX(0.9);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.fromArray(out, i * 3).applyMatrix4(m).toArray(out, i * 3);
  }
  return out;
}

const SAMPLERS = [sphere, knot, cube, stack, helix, galaxy];

/* ------------------------------------------------------------------ */

const vertex = /* glsl */ `
  attribute vec3 aS0;
  attribute vec3 aS1;
  attribute vec3 aS2;
  attribute vec3 aS3;
  attribute vec3 aS4;
  attribute vec3 aS5;
  attribute float aRand;
  uniform int uFrom;
  uniform int uTo;
  uniform float uMix;
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec3 vColor;
  varying float vRand;

  vec3 pick(int i) {
    if (i == 0) return aS0;
    if (i == 1) return aS1;
    if (i == 2) return aS2;
    if (i == 3) return aS3;
    if (i == 4) return aS4;
    return aS5;
  }

  void main() {
    vec3 a = pick(uFrom);
    vec3 b = pick(uTo);
    // Staggered morph: each particle leaves at a slightly different moment.
    float m = clamp(uMix * 1.5 - aRand * 0.5, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(a, b, m);
    float burst = sin(m * 3.14159);
    p += normalize(p + 0.0001) * burst * (0.25 + aRand * 0.45);
    p += vec3(
      sin(uTime * 0.9 + aRand * 20.0),
      cos(uTime * 0.7 + aRand * 15.0),
      sin(uTime * 0.6 + aRand * 9.0)
    ) * 0.035;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * (0.55 + aRand * 0.9) * (9.0 / -mv.z), 22.0);
    vColor = mix(uColorA, uColorB, clamp(aRand * 0.8 + p.y * 0.18 + 0.2, 0.0, 1.0));
    vRand = aRand;
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vRand;
  uniform float uOpacity;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor * (1.0 + (1.0 - d * 2.0) * 0.6), a * uOpacity);
  }
`;

const DEFAULT_A = new THREE.Color("#e4123a");
const DEFAULT_B = new THREE.Color("#4de3ff");
const tmpOffset = new THREE.Vector3();
const tmpTarget = new THREE.Vector3();
const tmpColor = new THREE.Color();

/** Soft radial sprite for the glow at the core's heart. */
function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * The animated central object. It rides along with the camera, sliding to a
 * new spot and morphing into a new formation at every section.
 */
export default function MorphCore({ count, compact }: { count: number; compact: boolean }) {
  const camera = useThree((s) => s.camera);
  const dpr = useThree((s) => s.viewport.dpr);
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const material = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const base = SAMPLERS[0](count);
    g.setAttribute("position", new THREE.BufferAttribute(base, 3));
    SAMPLERS.forEach((fn, i) => g.setAttribute(`aS${i}`, new THREE.BufferAttribute(i === 0 ? base : fn(count), 3)));
    const rand = new Float32Array(count);
    for (let i = 0; i < count; i++) rand[i] = Math.random();
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uFrom: { value: 0 },
      uTo: { value: 0 },
      uMix: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: 5.5 * dpr },
      uOpacity: { value: compact ? 0.32 : 0.6 },
      uColorA: { value: DEFAULT_A.clone() },
      uColorB: { value: DEFAULT_B.clone() },
    }),
    [dpr, compact]
  );

  const glowTexture = useMemo(makeGlowTexture, []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const g = group.current;
    const mat = material.current;
    if (!g || !mat) return;

    const s = THREE.MathUtils.clamp(world.station, 0, stations.length - 1);
    const i0 = Math.floor(s);
    const i1 = Math.min(i0 + 1, stations.length - 1);
    const f = s - i0;
    const A = stations[i0];
    const B = stations[i1];

    mat.uniforms.uFrom.value = A.shape;
    mat.uniforms.uTo.value = B.shape;
    mat.uniforms.uMix.value = A.shape === B.shape ? 0 : f;
    mat.uniforms.uTime.value += delta;

    // Camera-relative placement, interpolated between the two stations.
    const xScale = compact ? 0.15 : 1;
    tmpOffset.set(
      THREE.MathUtils.lerp(A.core[0], B.core[0], f) * xScale,
      THREE.MathUtils.lerp(A.core[1], B.core[1], f) + (compact ? 1.2 : 0),
      THREE.MathUtils.lerp(A.core[2], B.core[2], f) - (compact ? 1.5 : 0)
    );
    // Locked to the camera (which is already smoothed) so it can never lag
    // behind during a fast flight and drift into the lens.
    tmpTarget.copy(tmpOffset).applyQuaternion(camera.quaternion).add(camera.position);
    g.position.copy(tmpTarget);
    const scale = THREE.MathUtils.lerp(A.coreScale, B.coreScale, f) * (compact ? 0.7 : 1);
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, scale, 4, delta));
    g.quaternion.copy(camera.quaternion);

    if (inner.current) {
      const t = state.clock.elapsedTime;
      inner.current.rotation.y = t * 0.18 + world.pointer.x * 0.5;
      inner.current.rotation.x = Math.sin(t * 0.2) * 0.2 - world.pointer.y * 0.35;
    }

    // Accent from hovered project cards; fall back to the brand duotone.
    const accent = world.accent ? tmpColor.set(world.accent) : null;
    const k = 1 - Math.exp(-5 * delta);
    mat.uniforms.uColorA.value.lerp(accent ?? DEFAULT_A, k);
    mat.uniforms.uColorB.value.lerp(accent ? tmpColor.clone().offsetHSL(0.08, 0, 0.15) : DEFAULT_B, k);
    if (glow.current) {
      (glow.current.material as THREE.SpriteMaterial).color.lerp(accent ?? DEFAULT_A, k);
    }
  });

  return (
    <group ref={group}>
      <group ref={inner}>
        <points geometry={geometry}>
          <shaderMaterial
            ref={material}
            vertexShader={vertex}
            fragmentShader={fragment}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>
      <sprite ref={glow} scale={[3.2, 3.2, 1]}>
        <spriteMaterial
          map={glowTexture}
          color={DEFAULT_A}
          transparent
          opacity={0.32}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}
