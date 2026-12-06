import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";
import { stations, type City } from "./stations";
import { LAND_H, LAND_MASK, LAND_W } from "./landMask";

/**
 * The round-the-world trip. A night globe rides beside the camera; each
 * section is a city, and scrolling flies a little plane along the route to
 * the next one while the globe turns to follow it.
 */

const D2R = Math.PI / 180;
const ROUTES = stations.length - 1;

export function latLon(lat: number, lon: number, out = new THREE.Vector3()) {
  const p = lat * D2R;
  const l = lon * D2R;
  return out.set(Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l));
}

/* ------------------------------ land dots ------------------------------ */

function landDots(count: number) {
  const mask = Uint8Array.from(atob(LAND_MASK), (c) => c.charCodeAt(0));
  const isLand = (lat: number, lon: number) => {
    const x = Math.min(LAND_W - 1, Math.floor(lon + 180));
    const y = Math.min(LAND_H - 1, Math.floor(90 - lat));
    const i = y * LAND_W + x;
    return (mask[i >> 3] >> (i & 7)) & 1;
  };
  const pos: number[] = [];
  const kind: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    v.set(Math.cos(th) * r, y, Math.sin(th) * r);
    const lat = Math.asin(v.y) / D2R;
    const lon = Math.atan2(v.x, v.z) / D2R;
    if (lat < -62 || !isLand(lat, lon)) continue; // skip Antarctica: it crowds the bottom
    pos.push(v.x, v.y, v.z);
    // A few warm "city lights" scattered over the land.
    kind.push(Math.random() < 0.07 ? 1 : Math.random());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 1));
  return g;
}

const dotVertex = /* glsl */ `
  attribute float aKind;
  uniform float uPx;
  uniform float uTime;
  varying float vKind;
  varying float vFacing;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vec3 n = normalize(normalMatrix * position);
    vFacing = dot(n, normalize(-mv.xyz));
    vKind = aKind;
    float light = aKind > 0.999 ? 1.6 : 1.0;
    gl_PointSize = uPx * light * (14.0 / -mv.z);
  }
`;
const dotFragment = /* glsl */ `
  uniform float uDim;
  uniform float uTime;
  varying float vKind;
  varying float vFacing;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.15, d);
    bool city = vKind > 0.999;
    vec3 land = mix(vec3(0.35, 0.62, 1.0), vec3(0.75, 0.9, 1.0), vKind);
    vec3 col = city ? vec3(1.0, 0.78, 0.42) * (0.8 + 0.4 * sin(uTime * 2.0 + vKind * 50.0)) : land;
    // Dots toward the limb fade, which rounds the globe off.
    float edge = smoothstep(0.0, 0.45, vFacing);
    gl_FragColor = vec4(col, a * edge * uDim * (city ? 1.0 : 0.75));
  }
`;

/* ------------------------------ ocean + air ----------------------------- */

const shellVertex = /* glsl */ `
  varying vec3 vN;
  varying vec3 vView;
  varying vec3 vObj;
  void main() {
    vObj = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const oceanFragment = /* glsl */ `
  uniform float uDim;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    float f = 1.0 - max(dot(vN, vView), 0.0);
    vec3 deep = vec3(0.012, 0.03, 0.08);
    vec3 rim = vec3(0.08, 0.25, 0.75);
    gl_FragColor = vec4(deep + rim * pow(f, 2.5) * (0.5 + 0.5 * uDim), 1.0);
  }
`;
const airFragment = /* glsl */ `
  uniform float uDim;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    // Back faces of a bigger shell: strongest hugging the planet, fading outward.
    float f = abs(dot(vN, vView));
    float a = pow(smoothstep(0.0, 0.5, f), 2.0) * 0.55;
    gl_FragColor = vec4(vec3(0.3, 0.6, 1.0), a * uDim);
  }
`;
const cloudFragment = /* glsl */ `
  uniform float uTime;
  uniform float uDim;
  varying vec3 vN;
  varying vec3 vView;
  varying vec3 vObj;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  void main() {
    vec3 p = vObj * 3.2 + vec3(uTime * 0.02, 0.0, uTime * 0.012);
    float n = noise(p) * 0.55 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.15;
    float c = smoothstep(0.55, 0.78, n);
    float facing = max(dot(vN, vView), 0.0);
    gl_FragColor = vec4(vec3(0.75, 0.85, 1.0), c * 0.22 * smoothstep(0.05, 0.5, facing) * uDim);
  }
`;

/* -------------------------------- routes -------------------------------- */

/** Great-circle arc from a to b, lifted off the surface; t in 0..1. */
function arcPoint(a: THREE.Vector3, b: THREE.Vector3, t: number, out: THREE.Vector3) {
  const angle = Math.max(a.angleTo(b), 1e-4);
  const s = Math.sin(angle);
  out
    .copy(a)
    .multiplyScalar(Math.sin((1 - t) * angle) / s)
    .addScaledVector(b, Math.sin(t * angle) / s);
  const lift = 0.06 + 0.32 * (angle / Math.PI);
  return out.normalize().multiplyScalar(1.03 + lift * Math.sin(Math.PI * t));
}

class Arc extends THREE.Curve<THREE.Vector3> {
  constructor(private a: THREE.Vector3, private b: THREE.Vector3) {
    super();
  }
  getPoint(t: number, out = new THREE.Vector3()) {
    return arcPoint(this.a, this.b, t, out);
  }
}

const routeVertex = /* glsl */ `
  varying float vT;
  void main() {
    vT = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const routeFragment = /* glsl */ `
  uniform float uDraw;
  uniform float uTime;
  uniform float uDim;
  varying float vT;
  void main() {
    float drawn = step(vT, uDraw);
    // Travelled legs: solid glow. Legs still to come: a faint dashed preview.
    float dash = step(0.5, fract(vT * 40.0 - uTime * 0.6));
    float a = drawn > 0.5 ? 0.95 : 0.16 * dash;
    vec3 col = drawn > 0.5 ? vec3(1.0, 0.8, 0.45) : vec3(0.6, 0.75, 1.0);
    gl_FragColor = vec4(col, a * uDim);
  }
`;

/* -------------------------------- plane -------------------------------- */

function planeGeometry() {
  // A tiny airliner pointing down +Z, built from simple shapes.
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.CylinderGeometry(0.11, 0.07, 1, 10);
  body.rotateX(Math.PI / 2);
  parts.push(body);
  const nose = new THREE.ConeGeometry(0.11, 0.3, 10);
  nose.rotateX(Math.PI / 2);
  nose.translate(0, 0, 0.65);
  parts.push(nose);
  const wing = new THREE.BoxGeometry(1.25, 0.04, 0.26);
  wing.translate(0, 0, 0.05);
  parts.push(wing);
  const tail = new THREE.BoxGeometry(0.45, 0.03, 0.14);
  tail.translate(0, 0, -0.42);
  parts.push(tail);
  const fin = new THREE.BoxGeometry(0.03, 0.26, 0.18);
  fin.translate(0, 0.14, -0.42);
  parts.push(fin);
  // Merge by hand (no BufferGeometryUtils import needed for 5 parts).
  const positions: number[] = [];
  const normals: number[] = [];
  for (const p of parts) {
    const g = p.index ? p.toNonIndexed() : p;
    positions.push(...(g.attributes.position.array as Float32Array));
    normals.push(...(g.attributes.normal.array as Float32Array));
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  return merged;
}

/* -------------------------------- labels -------------------------------- */

function labelTexture(text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.font = "600 52px ui-monospace, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255,190,90,0.9)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ffe2b0";
    ctx.fillText(text.toUpperCase(), 256, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function glowTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.3, "rgba(255,255,255,0.5)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}

/* -------------------------------- globe -------------------------------- */

const tmpOffset = new THREE.Vector3();
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpUp = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const VIEW_LAT = 0.12; // the plane sits a little above the globe's centre

function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export default function Globe({ dots = 16000, compact = false }: { dots?: number; compact?: boolean }) {
  const camera = useThree((s) => s.camera);
  const dpr = useThree((s) => s.viewport.dpr);
  const group = useRef<THREE.Group>(null);
  const aim = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Mesh>(null);
  const pulse = useRef<THREE.Sprite>(null);
  const label = useRef<THREE.Sprite>(null);
  const yaw = useRef<number | null>(null);
  const pitch = useRef(0);
  const shownLabel = useRef(-1);

  const cityVecs = useMemo(() => stations.map((s) => latLon(s.city.lat, s.city.lon)), []);
  const uniqueCities = useMemo(() => {
    const seen = new Map<string, { city: City; v: THREE.Vector3 }>();
    stations.forEach((s, i) => seen.set(s.city.name, { city: s.city, v: cityVecs[i] }));
    return [...seen.values()];
  }, [cityVecs]);

  const landGeo = useMemo(() => landDots(dots), [dots]);
  const routeGeos = useMemo(
    () => Array.from({ length: ROUTES }, (_, i) => new THREE.TubeGeometry(new Arc(cityVecs[i], cityVecs[i + 1]), 96, 0.006, 5, false)),
    [cityVecs]
  );
  const planeGeo = useMemo(planeGeometry, []);
  const glow = useMemo(glowTexture, []);
  const labels = useMemo(() => stations.map((s) => labelTexture(s.city.name)), []);

  const shared = useMemo(() => ({ uDim: { value: 1 }, uTime: { value: 0 } }), []);
  const dotUniforms = useMemo(() => ({ ...shared, uPx: { value: 1.6 * dpr } }), [shared, dpr]);
  const routeUniforms = useMemo(
    () => Array.from({ length: ROUTES }, () => ({ ...shared, uDraw: { value: 0 } })),
    [shared]
  );

  useEffect(
    () => () => {
      landGeo.dispose();
      routeGeos.forEach((g) => g.dispose());
      planeGeo.dispose();
      glow.dispose();
      labels.forEach((t) => t.dispose());
    },
    [landGeo, routeGeos, planeGeo, glow, labels]
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const g = group.current;
    const sp = spin.current;
    if (!g || !sp) return;
    shared.uTime.value += delta;
    shared.uDim.value = 1 - 0.7 * world.reading;

    const s = THREE.MathUtils.clamp(world.station, 0, stations.length - 1);
    const i0 = Math.floor(s);
    const i1 = Math.min(i0 + 1, stations.length - 1);
    const f = s - i0;
    const A = stations[i0];
    const B = stations[i1];

    // Camera-relative placement, like a window seat view beside the page.
    const xScale = compact ? 0.15 : 1;
    tmpOffset.set(
      THREE.MathUtils.lerp(A.core[0], B.core[0], f) * xScale,
      THREE.MathUtils.lerp(A.core[1], B.core[1], f) + (compact ? 1.4 : 0),
      THREE.MathUtils.lerp(A.core[2], B.core[2], f) - (compact ? 1.5 : 0)
    );
    g.position.copy(tmpOffset).applyQuaternion(camera.quaternion).add(camera.position);
    g.quaternion.copy(camera.quaternion);
    const scale = THREE.MathUtils.lerp(A.coreScale, B.coreScale, f) * 1.4 * (compact ? 0.8 : 1);
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, scale, 4, delta));

    // Where the plane is: on the current leg (parked at its start between flights).
    const leg = Math.min(i0, ROUTES - 1);
    const t = i0 >= ROUTES ? 1 : f;
    for (let r = 0; r < ROUTES; r++) routeUniforms[r].uDraw.value = r < leg ? 1 : r === leg ? t : 0;
    arcPoint(cityVecs[leg], cityVecs[leg + 1], t, tmpA);
    arcPoint(cityVecs[leg], cityVecs[leg + 1], Math.min(1, t + 0.02), tmpB);
    if (t >= 0.98) arcPoint(cityVecs[leg], cityVecs[leg + 1], 0.96, tmpB).sub(tmpA).negate().add(tmpA);
    const bob = Math.sin(state.clock.elapsedTime * 2) * 0.006 * (1 - world.warp);
    if (plane.current) {
      plane.current.position.copy(tmpA).multiplyScalar(1 + bob);
      tmpUp.copy(tmpA).normalize();
      tmpM.lookAt(tmpB, tmpA, tmpUp);
      plane.current.quaternion.setFromRotationMatrix(tmpM);
      plane.current.scale.setScalar(0.07);
    }

    // Turn the globe so the plane faces the viewer (shortest way round).
    // The globe sits off to the side, so "facing" means facing the camera,
    // not the globe's own +Z: aim at the camera's direction from the globe.
    tmpUp.copy(tmpOffset).negate().normalize();
    const viewLon = Math.atan2(tmpUp.x, tmpUp.z);
    const viewLat = Math.asin(THREE.MathUtils.clamp(tmpUp.y, -1, 1));
    if (aim.current) aim.current.rotation.y = viewLon;
    const ground = tmpB.copy(tmpA).normalize();
    const lon = Math.atan2(ground.x, ground.z);
    const lat = Math.asin(THREE.MathUtils.clamp(ground.y, -1, 1));
    const targetYaw = -lon + world.pointer.x * 0.35;
    if (yaw.current === null) yaw.current = targetYaw;
    yaw.current += wrapAngle(targetYaw - yaw.current) * (1 - Math.exp(-3.5 * delta));
    // Rotating about X by θ moves latitude φ to φ − θ; we want it at viewLat + VIEW_LAT.
    pitch.current = THREE.MathUtils.damp(pitch.current, lat - viewLat - VIEW_LAT + world.pointer.y * 0.2, 3.5, delta);
    sp.rotation.set(pitch.current, yaw.current, 0, "XYZ");

    // The city you're at: a pulsing pin and its name.
    const here = Math.round(s);
    const at = cityVecs[here];
    const settled = 1 - world.warp;
    if (pulse.current) {
      pulse.current.position.copy(at).multiplyScalar(1.01);
      const k = (state.clock.elapsedTime * 0.8) % 1;
      pulse.current.scale.setScalar(0.06 + k * 0.22);
      (pulse.current.material as THREE.SpriteMaterial).opacity = (1 - k) * 0.9 * settled * shared.uDim.value;
    }
    if (label.current) {
      if (shownLabel.current !== here) {
        shownLabel.current = here;
        (label.current.material as THREE.SpriteMaterial).map = labels[here];
        (label.current.material as THREE.SpriteMaterial).needsUpdate = true;
      }
      label.current.position.copy(at).multiplyScalar(1.03);
      (label.current.material as THREE.SpriteMaterial).opacity = settled * settled * (1 - 0.8 * world.reading);
    }
  });

  return (
    <group ref={group}>
      {/* Faint halo around the whole planet. */}
      <mesh scale={1.14} renderOrder={1}>
        <sphereGeometry args={[1, 48, 32]} />
        <shaderMaterial
          vertexShader={shellVertex}
          fragmentShader={airFragment}
          uniforms={shared}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <group ref={aim}>
      <group ref={spin}>
        <mesh>
          <sphereGeometry args={[0.995, 64, 48]} />
          <shaderMaterial vertexShader={shellVertex} fragmentShader={oceanFragment} uniforms={shared} />
        </mesh>
        <points geometry={landGeo}>
          <shaderMaterial
            vertexShader={dotVertex}
            fragmentShader={dotFragment}
            uniforms={dotUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
        <mesh scale={1.025}>
          <sphereGeometry args={[1, 64, 48]} />
          <shaderMaterial
            vertexShader={shellVertex}
            fragmentShader={cloudFragment}
            uniforms={shared}
            transparent
            depthWrite={false}
          />
        </mesh>
        {routeGeos.map((geo, i) => (
          <mesh key={i} geometry={geo}>
            <shaderMaterial
              vertexShader={routeVertex}
              fragmentShader={routeFragment}
              uniforms={routeUniforms[i]}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
        {uniqueCities.map(({ city, v }) => (
          <sprite key={city.name} position={v.clone().multiplyScalar(1.012)} scale={[0.07, 0.07, 1]}>
            <spriteMaterial map={glow} color="#ffc46b" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        ))}
        <sprite ref={pulse}>
          <spriteMaterial map={glow} color="#ffd38a" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <sprite ref={label} scale={[0.6, 0.15, 1]} center-x={0.5} center-y={-0.55}>
          <spriteMaterial transparent depthWrite={false} depthTest={false} />
        </sprite>
        <mesh ref={plane} geometry={planeGeo}>
          <meshStandardMaterial color="#f4f6fb" metalness={0.3} roughness={0.35} emissive="#ffffff" emissiveIntensity={0.35} />
        </mesh>
      </group>
      </group>
    </group>
  );
}
