import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";
import { stations } from "./stations";

/** How far back the icon sits, as a multiple of its station offset: behind the giant words. */
const DEPTH = 4.8;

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

/** Points sampled from text drawn on a canvas, extruded slightly for depth. */
function textShape(text: string, count: number, width = 3.4) {
  const W = 360;
  const H = 160;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const out = new Float32Array(count * 3);
  if (!ctx) return sphere(count);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${text.length > 3 ? 104 : 132}px ui-monospace, Consolas, "Courier New", monospace`;
  // Outline only: a crisp neon contour reads better than a dense filled blob.
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.strokeText(text, W / 2, H / 2 + 6);
  const data = ctx.getImageData(0, 0, W, H).data;
  const filled: number[] = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 128) filled.push(x, y);
  const n = filled.length / 2;
  if (!n) return sphere(count);
  const s = width / W;
  for (let i = 0; i < count; i++) {
    const j = Math.floor(Math.random() * n) * 2;
    const x = (filled[j] + Math.random() * 2 - W / 2) * s;
    const y = -(filled[j + 1] + Math.random() * 2 - H / 2) * s;
    out.set([x, y, (Math.random() - 0.5) * 0.35], i * 3);
  }
  return out;
}

const codeTag = (count: number) => textShape("</>", count, 3.9);
const braces = (count: number) => textShape("{ }", count, 3.6);

/** React-style atom: three tilted electron orbits around a nucleus. */
function atom(count: number) {
  const out = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  const tilts = [0, Math.PI / 3, -Math.PI / 3].map((a) => new THREE.Matrix4().makeRotationZ(a));
  for (let i = 0; i < count; i++) {
    if (i % 9 === 0) {
      const r = Math.random() * 0.28;
      v.randomDirection().multiplyScalar(r);
    } else {
      const a = Math.random() * Math.PI * 2;
      v.set(Math.cos(a) * 1.75, Math.sin(a) * 0.62, 0);
      v.x += (Math.random() - 0.5) * 0.06;
      v.y += (Math.random() - 0.5) * 0.06;
      v.z += (Math.random() - 0.5) * 0.06;
      v.applyMatrix4(tilts[i % 3]);
    }
    v.toArray(out, i * 3);
  }
  return out;
}

/** A terminal window: frame, title-bar dots and a ">_" prompt. */
function terminal(count: number) {
  const out = new Float32Array(count * 3);
  const prompt = textShape(">_", count, 2.2);
  const w = 1.9;
  const h = 1.3;
  for (let i = 0; i < count; i++) {
    const r = i % 10;
    let x: number, y: number;
    if (r < 4) {
      // frame
      const d = Math.random() * (4 * w + 4 * h);
      if (d < 2 * w) [x, y] = [-w + d, h];
      else if (d < 2 * w + 2 * h) [x, y] = [w, h - (d - 2 * w)];
      else if (d < 4 * w + 2 * h) [x, y] = [w - (d - 2 * w - 2 * h), -h];
      else [x, y] = [-w, -h + (d - 4 * w - 2 * h)];
    } else if (r < 5) {
      // title bar line and three dots
      if (Math.random() < 0.6) [x, y] = [-w + Math.random() * 2 * w, h - 0.32];
      else {
        const k = Math.floor(Math.random() * 3);
        const a = Math.random() * Math.PI * 2;
        const rr = Math.random() * 0.07;
        [x, y] = [-w + 0.25 + k * 0.22 + Math.cos(a) * rr, h - 0.16 + Math.sin(a) * rr];
      }
    } else {
      x = prompt[i * 3] * 0.8 - 0.55;
      y = prompt[i * 3 + 1] * 0.8 - 0.2;
    }
    out.set([x, y, (Math.random() - 0.5) * 0.2], i * 3);
  }
  return out;
}

/** A git graph: main line, a feature branch that forks and merges back. */
function gitGraph(count: number) {
  const out = new Float32Array(count * 3);
  const nodes: [number, number][] = [
    [-1.8, 0], [-0.9, 0], [0, 0], [0.9, 0], [1.8, 0],
    [-0.45, 0.95], [0.45, 0.95],
  ];
  const branch = (t: number): [number, number] => {
    // fork at -0.9 → up → across → merge at 0.9
    if (t < 0.25) return [-0.9 + t * 1.8, Math.sin((t / 0.25) * Math.PI / 2) * 0.95];
    if (t < 0.75) return [-0.45 + (t - 0.25) * 1.8, 0.95];
    return [0.45 + (t - 0.75) * 1.8, Math.cos(((t - 0.75) / 0.25) * Math.PI / 2) * 0.95];
  };
  for (let i = 0; i < count; i++) {
    const r = i % 10;
    let x: number, y: number;
    if (r < 3) [x, y] = [-1.8 + Math.random() * 3.6, 0];
    else if (r < 5) [x, y] = branch(Math.random());
    else {
      const [nx, ny] = nodes[i % nodes.length];
      const a = Math.random() * Math.PI * 2;
      const rr = 0.16 + (Math.random() - 0.5) * 0.04;
      [x, y] = [nx + Math.cos(a) * rr, ny + Math.sin(a) * rr];
    }
    out.set([x + (Math.random() - 0.5) * 0.04, y - 0.45 + (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.15], i * 3);
  }
  return out;
}

// One formation per station.shape: hero, about/training, services/principles, stack, experience, work.
const SAMPLERS = [codeTag, atom, braces, stack, terminal, gitGraph];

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
const DEFAULT_B = new THREE.Color("#fff0d2");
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

/* A soft cone of light falling on the core from above, like a spotlight
   picking out the one object in an empty stage. */
const beamVertex = /* glsl */ `
  varying float vY;
  varying float vEdge;
  void main() {
    vY = uv.y; // 0 at the wide bottom, 1 at the source
    vec3 n = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vEdge = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;
const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vY;
  varying float vEdge;
  void main() {
    // Bright core of the beam, soft edges, fading out toward the floor.
    float a = pow(vEdge, 2.2) * smoothstep(0.0, 0.55, vY) * smoothstep(1.0, 0.82, vY);
    gl_FragColor = vec4(uColor, a * uOpacity);
  }
`;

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
      // Points shrink with distance; scale them up with DEPTH so the icon keeps its density.
      uSize: { value: 4 * dpr * DEPTH },
      uOpacity: { value: compact ? 0.2 : 0.32 },
      uColorA: { value: DEFAULT_A.clone() },
      uColorB: { value: DEFAULT_B.clone() },
    }),
    [dpr, compact]
  );

  const glowTexture = useMemo(makeGlowTexture, []);
  const beamUniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color("#ffe1ad") }, uOpacity: { value: 0.22 } }),
    []
  );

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
    // Bright in the hero and in flight, faint behind text you are reading.
    mat.uniforms.uOpacity.value = (compact ? 0.2 : 0.32) * (1 - 0.8 * world.reading);

    // Camera-relative placement, interpolated between the two stations.
    const xScale = compact ? 0.15 : 1;
    tmpOffset.set(
      THREE.MathUtils.lerp(A.core[0], B.core[0], f) * xScale,
      // Kept low on screen, below the headings and copy.
      THREE.MathUtils.lerp(A.core[1], B.core[1], f) - 1.9 + (compact ? 0.4 : 0),
      THREE.MathUtils.lerp(A.core[2], B.core[2], f) - (compact ? 1.5 : 0)
    );
    // Pushed back behind the giant words, and scaled up to match, so it holds
    // the same place on screen but the words pass in front of it.
    tmpOffset.multiplyScalar(DEPTH);
    // Locked to the camera (which is already smoothed) so it can never lag
    // behind during a fast flight and drift into the lens.
    tmpTarget.copy(tmpOffset).applyQuaternion(camera.quaternion).add(camera.position);
    g.position.copy(tmpTarget);
    const scale = THREE.MathUtils.lerp(A.coreScale, B.coreScale, f) * (compact ? 0.7 : 1) * DEPTH;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, scale, 4, delta));
    g.quaternion.copy(camera.quaternion);

    if (inner.current) {
      const t = state.clock.elapsedTime;
      // Sway rather than spin, so the flat glyph formations stay readable.
      inner.current.rotation.y = Math.sin(t * 0.35) * 0.45 + world.pointer.x * 0.5;
      inner.current.rotation.x = Math.sin(t * 0.2) * 0.2 - world.pointer.y * 0.35;
    }

    // Accent from hovered project cards; fall back to the brand duotone.
    const accent = world.accent ? tmpColor.set(world.accent) : null;
    const k = 1 - Math.exp(-5 * delta);
    mat.uniforms.uColorA.value.lerp(accent ?? DEFAULT_A, k);
    mat.uniforms.uColorB.value.lerp(accent ? tmpColor.clone().offsetHSL(0.08, 0, 0.15) : DEFAULT_B, k);
    if (glow.current) {
      (glow.current.material as THREE.SpriteMaterial).color.lerp(accent ?? DEFAULT_A, k);
      (glow.current.material as THREE.SpriteMaterial).opacity = 0.16 * (1 - 0.8 * world.reading);
    }
    // The beam fades out in flight (the warp streaks take over) and while reading.
    beamUniforms.uOpacity.value = (compact ? 0.07 : 0.11) * (1 - 0.85 * world.warp) * (1 - 0.9 * world.reading);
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
      <mesh position={[0, 4.2, 0]} renderOrder={-1}>
        <cylinderGeometry args={[0.12, 2.4, 10, 48, 1, true]} />
        <shaderMaterial
          vertexShader={beamVertex}
          fragmentShader={beamFragment}
          uniforms={beamUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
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
