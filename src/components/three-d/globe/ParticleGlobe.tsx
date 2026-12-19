import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import IslandCanvas from "../IslandCanvas";
import { COIMBATORE, decaySpin, decodeMask, facingRotation, landPoints, latLonToVec3 } from "./land";

const BONE = new THREE.Color("#f4f1ee");
const LIME = new THREE.Color("#d4fd61");
const AUTO_SPIN = 0.06; // rad/s about y
const IDLE_HOME = 3; // s before it turns home
const HOME_W = 3.4; // critically damped, settles in about 1.2 s
const PULSE = 2.4; // s between ring pulses
const DRAG = 0.0055; // rad per px

let maskPromise: Promise<Uint8Array> | null = null;
function loadMask(): Promise<Uint8Array> {
  maskPromise ??= fetch(`${import.meta.env.BASE_URL}studio/land-360x180.bin`)
    .then((r) => {
      if (!r.ok) throw new Error(`land mask ${r.status}`);
      return r.arrayBuffer();
    })
    .then((b) => new Uint8Array(b));
  return maskPromise;
}

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const vert = /* glsl */ `
  attribute float seed;
  uniform float time;
  uniform float size;
  uniform float radius;
  varying float vFace;
  varying float vRim;
  void main() {
    vec3 n = normalize(position);
    vec3 t1 = normalize(cross(n, abs(n.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
    vec3 t2 = cross(n, t1);
    float a = 0.004 * radius;
    vec3 p = position + a * (sin(time * 0.7 + seed * 6.283) * t1 + cos(time * 0.53 + seed * 9.1) * t2);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 nv = normalize(normalMatrix * n);
    vec3 toCam = normalize(-mv.xyz);
    float f = dot(nv, toCam);
    vFace = f;
    vRim = 1.0 - f;
    gl_PointSize = size * (0.75 + 0.5 * fract(seed * 7.13)) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const frag = /* glsl */ `
  uniform vec3 color;
  uniform float opacity;
  varying float vFace;
  varying float vRim;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.18, d);
    a *= smoothstep(-0.02, 0.18, vFace);
    a *= 0.7 + 0.9 * vRim * vRim;
    gl_FragColor = vec4(color, a * opacity);
  }
`;

function haloTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  // An atmosphere: clear in the middle, a blue glow round the limb.
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(9,62,120,0)");
  grd.addColorStop(0.5, "rgba(9,62,120,0.04)");
  grd.addColorStop(0.64, "rgba(9,62,120,0.45)");
  grd.addColorStop(0.72, "rgba(9,62,120,0.18)");
  grd.addColorStop(1, "rgba(9,62,120,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Spin = { rx: number; ry: number; vx: number; vy: number; hx: number; hy: number; idle: number; held: boolean };

/**
 * The continents as points on a turning sphere, for use inside any R3F
 * canvas. Drag spins it (x held within ±0.6 rad); a release keeps its
 * momentum; after three idle seconds it turns home to Coimbatore, marked by
 * a lime point that pulses.
 */
export function GlobeScene({ radius = 1, count, position }: { radius?: number; count?: number; position?: [number, number, number] }) {
  const group = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const n = count ?? (typeof window !== "undefined" && window.innerWidth < 768 ? 6000 : 14000);

  useEffect(() => {
    let dead = false;
    let made: THREE.BufferGeometry | null = null;
    loadMask().then((bytes) => {
      if (dead) return;
      const pts = landPoints(decodeMask(bytes, 360, 180), n, seeded(11));
      const pos = new Float32Array(pts.length * 3);
      const seed = new Float32Array(pts.length);
      const rand = seeded(5);
      pts.forEach(([lat, lon], i) => {
        pos.set(latLonToVec3(lat, lon, radius), i * 3);
        seed[i] = rand();
      });
      made = new THREE.BufferGeometry();
      made.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      made.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
      setGeo(made);
    }).catch(() => {});
    return () => {
      dead = true;
      made?.dispose();
    };
  }, [n, radius]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        uniforms: { time: { value: 0 }, size: { value: 10 * radius }, radius: { value: radius }, color: { value: BONE }, opacity: { value: 0.55 } },
      }),
    [radius],
  );
  const halo = useMemo(() => haloTexture(), []);
  const dpr = useThree((st) => st.viewport.dpr);
  useEffect(() => {
    mat.uniforms.size.value = 10 * radius * dpr;
  }, [mat, radius, dpr]);
  useEffect(() => () => {
    mat.dispose();
    halo.dispose();
  }, [mat, halo]);

  const home = facingRotation(COIMBATORE.lat, COIMBATORE.lon);
  const spin = useRef<Spin>({ rx: home.x, ry: home.y - 1.1, vx: 0, vy: 0, hx: 0, hy: 0, idle: 0, held: false });
  const marker = useMemo(() => latLonToVec3(COIMBATORE.lat, COIMBATORE.lon, radius * 1.004), [radius]);
  const markerQuat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...marker).normalize()), [marker]);

  // Drag: start on the sphere, follow the pointer anywhere, release keeps the spin.
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = spin.current;
    s.held = true;
    s.vx = s.vy = 0;
    s.idle = 0;
    let lx = e.clientX, ly = e.clientY, lt = performance.now();
    const move = (ev: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(1, now - lt) / 1000;
      const dx = (ev.clientX - lx) * DRAG, dy = (ev.clientY - ly) * DRAG;
      s.ry += dx;
      s.rx = THREE.MathUtils.clamp(s.rx + dy, -0.6, 0.6);
      s.vy = THREE.MathUtils.lerp(s.vy, dx / dt, 0.5);
      s.vx = THREE.MathUtils.lerp(s.vx, dy / dt, 0.5);
      lx = ev.clientX; ly = ev.clientY; lt = now;
    };
    const end = (keep: boolean) => () => {
      s.held = false;
      s.idle = 0;
      if (!keep || performance.now() - lt > 120) s.vx = s.vy = 0;
      off();
    };
    const up = end(true), cancel = end(false);
    const off = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
  };

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const s = spin.current;
    mat.uniforms.time.value = state.clock.elapsedTime;
    if (!s.held) {
      s.idle += dt;
      s.vx = decaySpin(s.vx, dt);
      s.vy = decaySpin(s.vy, dt);
      if (s.idle > IDLE_HOME && Math.abs(s.vy) < 0.3) {
        // Turn home the short way round, critically damped.
        const ty = s.ry + Math.atan2(Math.sin(home.y - s.ry), Math.cos(home.y - s.ry));
        s.hy += (-HOME_W * HOME_W * (s.ry - ty) - 2 * HOME_W * s.hy) * dt;
        s.hx += (-HOME_W * HOME_W * (s.rx - home.x) - 2 * HOME_W * s.hx) * dt;
        s.ry += s.hy * dt;
        s.rx += s.hx * dt;
      } else {
        s.hx = s.hy = 0;
        s.ry += (AUTO_SPIN + s.vy) * dt;
        s.rx = THREE.MathUtils.clamp(s.rx + s.vx * dt, -0.6, 0.6);
      }
    }
    if (group.current) group.current.rotation.set(s.rx, s.ry, 0, "XYZ");
    if (ring.current) {
      const k = (state.clock.elapsedTime % PULSE) / PULSE;
      const sc = radius * (0.02 + 0.11 * k);
      ring.current.scale.set(sc, sc, sc);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k) * (1 - k);
    }
  });

  return (
    <group position={position}>
      <sprite scale={[radius * 3.1, radius * 3.1, 1]} renderOrder={-1}>
        <spriteMaterial map={halo} transparent depthWrite={false} />
      </sprite>
      <group ref={group}>
        {/* Hides the far side of the marker and takes the drag. */}
        <mesh onPointerDown={onDown}>
          <sphereGeometry args={[radius * 0.985, 48, 32]} />
          <meshBasicMaterial colorWrite={false} />
        </mesh>
        {geo && <points geometry={geo} material={mat} />}
        <group position={marker} quaternion={markerQuat}>
          <mesh>
            <circleGeometry args={[radius * 0.018, 20]} />
            <meshBasicMaterial color={LIME} toneMapped={false} />
          </mesh>
          <mesh ref={ring}>
            <ringGeometry args={[0.8, 1, 40]} />
            <meshBasicMaterial color={LIME} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** The globe on its own canvas. */
export default function ParticleGlobe({ className }: { className?: string }) {
  return (
    <IslandCanvas className={className} camera={{ position: [0, 0.35, 4.2], fov: 35 }}>
      <GlobeScene />
    </IslandCanvas>
  );
}
