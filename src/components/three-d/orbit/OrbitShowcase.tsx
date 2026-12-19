import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { projects } from "../../../data/resume";
import { POSTER_H, POSTER_W, drawProjectPoster, postersReady } from "../../sections/projectPosters";
import IslandCanvas from "../IslandCanvas";
import { bringTo, dragRing, frontIndex, releaseRing, ringKey, stepRing, type Ring } from "./ring";

const N = projects.length;
const TAU = Math.PI * 2;
const SLOT = TAU / N;
const SPAN = SLOT * 0.86;
const LIME = new THREE.Color("#d4fd61");

const two = (n: number) => String(n).padStart(2, "0");

type Layout = { radius: number; tiltX: number; tiltZ: number; camZ: number; fov: number };
const layoutFor = (phone: boolean): Layout =>
  phone
    ? { radius: 2.4, tiltX: (-8 * Math.PI) / 180, tiltZ: (4 * Math.PI) / 180, camZ: 0, fov: 48 }
    : { radius: 3.2, tiltX: (-14 * Math.PI) / 180, tiltZ: (6 * Math.PI) / 180, camZ: -0.35, fov: 40 };

function posterTexture(i: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = POSTER_W;
  c.height = POSTER_H;
  drawProjectPoster(c.getContext("2d")!, projects[i], i, POSTER_W, POSTER_H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  // Seen from inside the ring: mirror so the poster reads the right way round.
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = -1;
  t.offset.x = 1;
  return t;
}

/** The ring of covers, seen from inside, wrapping round the viewer. */
function RingScene({ ring, layout, onFront, onOpen }: { ring: React.MutableRefObject<Ring>; layout: Layout; onFront(i: number): void; onOpen(i: number): void }) {
  const { gl, scene } = useThree();
  const { radius: R } = layout;
  const height = 2 * R * Math.sin(SPAN / 2) * (9 / 16);

  const { geo, frame, mats, maps } = useMemo(() => {
    // A slice of the cylinder centred on θ = π, which faces the camera down −z.
    const geo = new THREE.CylinderGeometry(R, R, height, 28, 1, true, Math.PI - SPAN / 2, SPAN);
    const frame = new THREE.CylinderGeometry(R + 0.012, R + 0.012, height + 0.05, 28, 1, true, Math.PI - SPAN / 2 - 0.01, SPAN + 0.02);
    const maps = projects.map((_, i) => posterTexture(i));
    const mats = maps.map(
      (map) =>
        new THREE.MeshPhysicalMaterial({
          map,
          emissiveMap: map,
          emissive: new THREE.Color("#ffffff"),
          emissiveIntensity: 0.75,
          roughness: 0.32,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          envMapIntensity: 0.9,
          side: THREE.BackSide,
          transparent: true,
        }),
    );
    return { geo, frame, mats, maps };
  }, [R, height]);

  // Fonts arrive later than the first paint: draw the posters again.
  useEffect(() => {
    let dead = false;
    postersReady().then(() => {
      if (dead) return;
      maps.forEach((t, i) => {
        drawProjectPoster((t.image as HTMLCanvasElement).getContext("2d")!, projects[i], i, POSTER_W, POSTER_H);
        t.needsUpdate = true;
      });
    });
    return () => {
      dead = true;
      geo.dispose();
      frame.dispose();
      mats.forEach((m) => m.dispose());
      maps.forEach((t) => t.dispose());
    };
  }, [geo, frame, mats, maps]);

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const before = scene.environment;
    scene.environment = env;
    return () => {
      scene.environment = before;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);

  const cards = useRef<(THREE.Group | null)[]>([]);
  const edge = useRef<THREE.Mesh>(null);
  const front = useRef(-1);

  useFrame((_, rawDt) => {
    const r = ring.current;
    stepRing(r, N, Math.min(rawDt, 1 / 30));
    const f = frontIndex(r.angle, N);
    if (f !== front.current) {
      front.current = f;
      onFront(f);
    }
    for (let i = 0; i < N; i++) {
      // Card i's place on the ring once it has turned by −angle, as a signed angle from the front.
      const phi = Math.atan2(Math.sin(i * SLOT - r.angle), Math.cos(i * SLOT - r.angle));
      const g = cards.current[i];
      if (g) g.rotation.y = -phi;
      // Brightest at the front, fading round the sides.
      const k = THREE.MathUtils.clamp(Math.cos(phi), 0, 1);
      mats[i].emissiveIntensity = 0.2 + 0.6 * k;
      mats[i].opacity = 0.25 + 0.75 * Math.max(k, 0.3);
      if (i === f && edge.current) {
        edge.current.rotation.y = -phi;
        (edge.current.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp(1 - Math.abs(phi) / (SLOT * 0.5), 0, 1);
      }
    }
  });

  const onClick = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return; // that was a drag
    if (i === frontIndex(ring.current.angle, N) && ring.current.target == null) onOpen(i);
    else bringTo(ring.current, i, N);
  };

  return (
    <group rotation={[layout.tiltX, 0, layout.tiltZ]}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[0, 3, 3]} intensity={1.2} color="#f4f1ee" />
      <pointLight position={[0, -1.5, -R * 0.6]} intensity={6} distance={R * 3} color="#093e78" />
      <mesh ref={edge} geometry={frame} renderOrder={0}>
        <meshBasicMaterial color={LIME} side={THREE.BackSide} transparent toneMapped={false} />
      </mesh>
      {projects.map((p, i) => (
        <group key={p.key} ref={(g) => (cards.current[i] = g)}>
          <mesh geometry={geo} material={mats[i]} renderOrder={1} onClick={onClick(i)} />
        </group>
      ))}
    </group>
  );
}

/**
 * Projects as an orbit of their code-drawn covers. Drag (or swipe) to throw
 * it; it comes to rest on a card. Click a card to bring it round; click the
 * front card, or press Enter, to open it. Arrows turn it a card at a time.
 */
export default function OrbitShowcase({ onOpen }: { onOpen(i: number): void }) {
  const ring = useRef<Ring>({ angle: 0, vel: 0, target: null, dragging: false });
  const box = useRef<HTMLDivElement>(null);
  const [front, setFront] = useState(0);
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  useEffect(() => {
    const on = () => setPhone(window.innerWidth < 768);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const layout = layoutFor(phone);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = ring.current;
    const w = box.current?.clientWidth || window.innerWidth;
    let lx = e.clientX, lt = performance.now(), v = 0, started = false;
    const sx = e.clientX;
    const move = (ev: PointerEvent) => {
      if (!started && Math.abs(ev.clientX - sx) > 4) {
        started = true;
        r.dragging = true;
      }
      if (!started) return;
      const now = performance.now();
      dragRing(r, ev.clientX - lx, w);
      v = THREE.MathUtils.lerp(v, (ev.clientX - lx) / Math.max(1, now - lt), 0.6);
      lx = ev.clientX;
      lt = now;
    };
    const finish = (keep: boolean) => () => {
      if (started) releaseRing(r, keep && performance.now() - lt < 100 ? v : 0, w);
      r.dragging = false;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
    };
    const up = finish(true), cancel = finish(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
  };

  return (
    <div className="orbit">
      <IslandCanvas
        boxRef={box}
        className="orbit-stage"
        camera={{ position: [0, 0.15, layout.camZ], fov: layout.fov, near: 0.05 }}
        label="Projects — arrows turn the ring, Enter opens the front project"
        onPointerDown={onPointerDown}
        onKeyDown={(e) => {
          if (ringKey(ring.current, e.key, N) === "open") {
            e.preventDefault();
            onOpen(frontIndex(ring.current.angle, N));
          } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault();
        }}
      >
        <CameraAim layout={layout} />
        <RingScene ring={ring} layout={layout} onFront={setFront} onOpen={onOpen} />
      </IslandCanvas>
      <p className="orbit-caption" aria-live="polite">
        <span className="orbit-caption-title">{projects[front].title}</span>
        <span className="t-hud">
          {two(front + 1)} / {two(N)}
        </span>
      </p>
    </div>
  );
}

/** Points the camera at the front card, wherever the ring's tilt has put it. */
function CameraAim({ layout }: { layout: Layout }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const at = new THREE.Vector3(0, 0, -layout.radius).applyEuler(new THREE.Euler(layout.tiltX, 0, layout.tiltZ));
    camera.position.set(at.x * 0.1, at.y * 0.1 + 0.05, layout.camZ);
    camera.lookAt(at);
  }, [camera, layout]);
  return null;
}
