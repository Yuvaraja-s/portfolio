import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { projects } from "../../data/resume";
import { world } from "../../lib/world";
import { MULTIVERSE_ORIGIN, worldFor, type ProjectWorld } from "./multiverse";

const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// Night beyond the portal: an obsidian-to-graphite fall, red nebula in slow
// fbm, sparse stars, and a great red ring hanging at the corridor's far end.
const skyFragment = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform float uTime;
float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), u.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), u.x), u.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), u.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), u.x), u.y),
    u.z);
}
float fbm(vec3 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.02 + 3.7; a *= 0.5; }
  return v;
}
void main() {
  vec3 d = normalize(vDir);
  vec3 col = mix(vec3(0.075, 0.08, 0.1), vec3(0.03, 0.035, 0.045), smoothstep(-0.3, 0.6, d.y));
  float n = fbm(d * 2.6 + vec3(uTime * 0.01, 0.0, uTime * 0.006));
  float wisps = smoothstep(0.45, 0.8, n);
  col += vec3(0.38, 0.02, 0.07) * wisps * 0.9 + vec3(0.33, 0.34, 0.38) * pow(n, 6.0) * 0.5;
  float s = hash(floor(d * 240.0));
  col += vec3(0.95, 0.92, 0.9) * step(0.9984, s) * (0.6 + 0.4 * sin(uTime * 2.0 + s * 90.0));
  float far = acos(clamp(dot(d, normalize(vec3(0.0, 0.08, -1.0))), -1.0, 1.0));
  col += vec3(0.89, 0.15, 0.21) * exp(-pow((far - 0.36) / 0.012, 2.0)) * 1.4;
  col += vec3(0.71, 0.04, 0.13) * exp(-pow((far - 0.36) / 0.08, 2.0)) * 0.35;
  gl_FragColor = vec4(col, 1.0);
}`;

const SKY_RADIUS = 300;
const LABEL = { w: 512, h: 128 };

/** A structure's caption: its number in red and the project's title, drawn once. */
function drawLabel(no: string, title: string): THREE.CanvasTexture | null {
  const c = document.createElement("canvas");
  c.width = LABEL.w;
  c.height = LABEL.h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.font = '96px "Bebas Neue", Impact, sans-serif';
  ctx.fillStyle = "#e32636";
  ctx.textBaseline = "middle";
  ctx.fillText(no, 8, 70);
  const x = 8 + ctx.measureText(no).width + 22;
  let px = 40;
  do ctx.font = `700 ${px}px "Space Grotesk Variable", system-ui, sans-serif`;
  while (ctx.measureText(title).width > LABEL.w - x - 8 && (px -= 2) > 18);
  ctx.fillStyle = "#f4f1ee";
  ctx.fillText(title, x, 68, LABEL.w - x - 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

type Built = ReturnType<typeof build>;

function build(worlds: ProjectWorld[]) {
  const geo = {
    island: new THREE.CylinderGeometry(3.2, 0.5, 3, 7, 1).translate(0, -1.5, 0),
    tower: new THREE.BoxGeometry(2.6, 11, 2.6).translate(0, 5.5, 0),
    cap: new THREE.BoxGeometry(1.4, 3, 1.4).translate(0, 12.5, 0),
    ring: new THREE.TorusGeometry(4, 0.35, 10, 48).translate(0, 5.6, 0),
    shard: new THREE.OctahedronGeometry(1, 0).scale(2.2, 6, 2.2).translate(0, 6.6, 0),
    sliver: new THREE.OctahedronGeometry(1, 0).scale(0.6, 1.8, 0.6),
    globe: new THREE.IcosahedronGeometry(2.4, 2).translate(0, 5.6, 0),
    orbit: new THREE.TorusGeometry(4.2, 0.05, 6, 64),
    moon: new THREE.SphereGeometry(0.45, 12, 8),
    label: new THREE.PlaneGeometry(6.4, 1.6),
    disc: new THREE.CircleGeometry(3.6, 48).translate(0, 5.6, 0),
  };
  const edges = {
    island: new THREE.EdgesGeometry(geo.island, 20),
    tower: new THREE.EdgesGeometry(geo.tower),
    cap: new THREE.EdgesGeometry(geo.cap),
    shard: new THREE.EdgesGeometry(geo.shard),
    globe: new THREE.EdgesGeometry(geo.globe, 25),
  };
  const rock = new THREE.MeshStandardMaterial({ color: "#191b22", roughness: 0.9, metalness: 0.1, flatShading: true });
  const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, uniforms: { uTime: { value: 0 } }, vertexShader: skyVertex, fragmentShader: skyFragment });
  const items = worlds.map((w, i) => {
    const body = new THREE.MeshStandardMaterial({ color: "#121318", emissive: w.color, emissiveIntensity: 0.2, roughness: 0.45, metalness: 0.6, flatShading: true });
    const line = new THREE.LineBasicMaterial({ color: w.color, transparent: true, opacity: 0.6, toneMapped: false });
    const glow = new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const map = drawLabel(String(i + 1).padStart(2, "0"), projects[i].title);
    const label = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, visible: !!map });
    return { body, line, glow, label, map, lift: 0 };
  });
  return { geo, edges, rock, sky, items };
}

function dispose(b: Built) {
  Object.values(b.geo).forEach((g) => g.dispose());
  Object.values(b.edges).forEach((g) => g.dispose());
  b.rock.dispose();
  b.sky.dispose();
  for (const it of b.items) {
    it.body.dispose();
    it.line.dispose();
    it.glow.dispose();
    it.label.dispose();
    it.map?.dispose();
  }
}

/** One project's floating island and the structure on it, in its shape. */
function Structure({ w, i, b }: { w: ProjectWorld; i: number; b: Built }) {
  const { geo, edges, rock } = b;
  const it = b.items[i];
  return (
    <group position={w.pos} name={`structure-${projects[i].key}`} userData={{ i }}>
      <mesh geometry={geo.island} material={rock} />
      <lineSegments geometry={edges.island} material={it.line} />
      <mesh geometry={geo.label} material={it.label} position={[0, -0.9, 3.35]} />
      <group name="spin" userData={{ spin: i % 2 ? 0.12 : -0.12 }}>
        {w.shape === "tower" && (
          <>
            <mesh geometry={geo.tower} material={it.body} />
            <lineSegments geometry={edges.tower} material={it.line} />
            <mesh geometry={geo.cap} material={it.body} />
            <lineSegments geometry={edges.cap} material={it.line} />
          </>
        )}
        {w.shape === "ring" && (
          <>
            <mesh geometry={geo.ring} material={it.body} />
            <mesh geometry={geo.disc} material={it.glow} />
          </>
        )}
        {w.shape === "shard" && (
          <>
            <mesh geometry={geo.shard} material={it.body} />
            <lineSegments geometry={edges.shard} material={it.line} />
            {[0, 1, 2].map((k) => (
              <mesh key={k} geometry={geo.sliver} material={it.body} position={[Math.cos((k * 2 * Math.PI) / 3) * 3.4, 4 + k * 1.6, Math.sin((k * 2 * Math.PI) / 3) * 3.4]} />
            ))}
          </>
        )}
        {w.shape === "orbit" && (
          <>
            <mesh geometry={geo.globe} material={it.body} />
            <lineSegments geometry={edges.globe} material={it.line} />
            <mesh geometry={geo.orbit} material={it.glow} position={[0, 5.6, 0]} rotation={[1.2, 0, 0.3]} />
            <mesh geometry={geo.orbit} material={it.glow} position={[0, 5.6, 0]} rotation={[1.9, 0.4, -0.2]} />
            <mesh geometry={geo.moon} material={it.body} position={[4.2, 5.6, 0]} />
          </>
        )}
      </group>
    </group>
  );
}

/**
 * Chapter 04's world beyond the portal: a night sky of red nebula and stars
 * with a great ring at the far end, a platform under the hero, and one
 * floating structure per project down a corridor (multiverse.ts). The
 * structure of the project being read, hovered or opened glows up. Built
 * only once the reader nears the chapter; shown only while it is the set.
 */
export default function Multiverse({ sky = true }: { sky?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const [near, setNear] = useState(false);
  const worlds = useMemo(() => projects.map(worldFor), []);
  const built = useMemo(() => (near ? build(worlds) : null), [near, worlds]);
  useEffect(() => () => void (built && dispose(built)), [built]);

  useFrame(({ clock }, dt) => {
    const sc = world.scene;
    if (!near && (world.station >= 3.5 || sc?.set === 2)) setNear(true);
    const g = group.current;
    if (!g) return;
    g.visible = sc?.set === 2;
    if (!g.visible || !built) return;
    const t = clock.elapsedTime;
    built.sky.uniforms.uTime.value = t;
    const lit = world.hoverProject ?? world.project;
    const read = Math.round(world.projectFocus);
    const k = 1 - Math.pow(1 - 0.08, Math.min(10, dt * 60));
    g.children.forEach((c) => {
      const i = c.userData.i as number | undefined;
      if (i === undefined) return;
      const it = built.items[i];
      const on = projects[i].key === lit || i === read ? 1 : 0;
      it.lift += (on - it.lift) * k;
      it.body.emissiveIntensity = 0.2 + it.lift * 0.9;
      it.line.opacity = 0.55 + it.lift * 0.45;
      it.glow.opacity = 0.1 + it.lift * 0.25;
      c.position.y = worlds[i].pos[1] + Math.sin(t * 0.5 + i * 1.7) * 0.5;
      const spin = c.children.find((o) => o.name === "spin");
      if (spin) spin.rotation.y += (spin.userData.spin as number) * Math.min(dt, 0.1);
    });
  });

  return (
    <group ref={group} name="multiverse" position={MULTIVERSE_ORIGIN} visible={false}>
      {built && (
        <>
          {/* Drawn after the city's own sky, and writing depth so the far-off city cannot show through. */}
          {sky && (
            <mesh material={built.sky} renderOrder={-0.5}>
              <sphereGeometry args={[SKY_RADIUS, 48, 24]} />
            </mesh>
          )}
          {/* The platform the hero lands on through the portal. */}
          <group position={[0, 0, 12]}>
            <mesh geometry={built.geo.island} material={built.rock} scale={[1.1, 0.8, 1.1]} />
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.6, 2.85, 48]} />
              <meshBasicMaterial color="#e32636" toneMapped={false} />
            </mesh>
          </group>
          {worlds.map((w, i) => (
            <Structure key={projects[i].key} w={w} i={i} b={built} />
          ))}
        </>
      )}
    </group>
  );
}
