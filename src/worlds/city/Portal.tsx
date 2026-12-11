import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { LAB_PORTAL } from "./choreography";

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// A disc: an fbm swirl falling away down a tunnel, a bright far end, and a
// rim split into red, bone and steel-blue like a lens edge.
const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uOpen;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  float a = atan(p.y, p.x);
  float depth = 0.32 / (r + 0.06);
  float a2 = a + depth * 0.55 - uTime * 0.4;
  vec2 ring = vec2(cos(a2), sin(a2));
  float n = fbm(ring * 1.6 + vec2(depth * 1.1 - uTime * 1.3, depth * 0.6));
  float streak = smoothstep(0.52, 0.86, n);
  vec3 col = mix(vec3(0.03, 0.035, 0.045), vec3(0.42, 0.02, 0.08), n);
  col += vec3(0.89, 0.15, 0.21) * streak * smoothstep(0.05, 0.6, r);
  col += vec3(0.96, 0.9, 0.86) * exp(-r * 7.0) * 1.2;
  // The rim, wobbling with the swirl, split by channel.
  vec2 rw = vec2(cos(a - uTime * 0.7), sin(a - uTime * 0.7));
  float rr = r + (noise(rw * 3.0 + uTime) - 0.5) * 0.035;
  float red = exp(-pow((rr - 0.905) / 0.028, 2.0));
  float bone = exp(-pow((rr - 0.93) / 0.018, 2.0));
  float blue = exp(-pow((rr - 0.952) / 0.014, 2.0));
  col += vec3(1.0, 0.16, 0.2) * red * 1.6 + vec3(0.96, 0.92, 0.88) * bone * 1.1 + vec3(0.45, 0.6, 1.0) * blue * 0.8;
  col *= 0.65 + 0.35 * uOpen;
  float alpha = smoothstep(1.0, 0.965, r);
  gl_FragColor = vec4(col, alpha);
}`;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** The lab's portal disc at its fullest: wide enough to fill the view from the half metre the camera stops at. */
const LAB_RADIUS = 2.25;

/**
 * The portal between the city and the multiverse, scaled by the
 * choreography's `portal`. In the lab it is a disc on the far wall that the
 * camera flies into; through the multiverse and back on the roof it rides
 * the camera as an iris that fills the view and closes again, so the cuts
 * between sets happen under it. All of it follows the scroll both ways.
 */
export default function Portal() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const disc = useRef<THREE.Mesh>(null);
  const frame = useRef<THREE.Group>(null);
  const built = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      uniforms: { uTime: { value: 0 }, uOpen: { value: 0 } },
      vertexShader: vertex,
      fragmentShader: fragment,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    const steel = new THREE.MeshStandardMaterial({ color: "#2a2c33", metalness: 0.8, roughness: 0.35 });
    const led = new THREE.MeshBasicMaterial({ color: "#e32636", toneMapped: false });
    return { material, geometry, steel, led, fwd: new THREE.Vector3() };
  }, []);
  useEffect(
    () => () => {
      built.material.dispose();
      built.geometry.dispose();
      built.steel.dispose();
      built.led.dispose();
    },
    [built],
  );

  useFrame(({ clock }) => {
    const sc = world.scene;
    const m = disc.current;
    if (!m) return;
    if (frame.current) frame.current.visible = sc?.set === 1;
    if (!sc || sc.portal <= 0.001) {
      m.visible = false;
      return;
    }
    const st = world.station;
    let r: number;
    const iris = sc.set !== 1;
    if (!iris) {
      r = sc.portal * LAB_RADIUS;
      m.position.set(LAB_PORTAL[0], LAB_PORTAL[1], LAB_PORTAL[2]);
      m.quaternion.identity();
    } else {
      // Through the multiverse the iris opens away after the cut in, and closes in again before the cut out.
      const open = sc.set === 2 ? Math.max(clamp01((4.97 - st) / 0.12), smooth(5.28, 5.4, st)) : 1;
      const half = Math.tan((camera.fov * Math.PI) / 360);
      const cover = half * Math.sqrt(1 + (size.width / Math.max(1, size.height)) ** 2) * 1.08;
      r = sc.portal * open * cover;
      camera.getWorldDirection(built.fwd);
      m.position.copy(camera.position).add(built.fwd);
      m.quaternion.copy(camera.quaternion);
    }
    m.visible = r > 0.002;
    m.scale.setScalar(Math.max(r, 0.0001));
    built.material.depthTest = !iris;
    m.renderOrder = iris ? 50 : 1;
    built.material.uniforms.uTime.value = clock.elapsedTime;
    built.material.uniforms.uOpen.value = sc.portal;
  });

  return (
    <group name="portal">
      <mesh ref={disc} geometry={built.geometry} material={built.material} frustumCulled={false} visible={false} />
      {/* The dormant frame on the lab's far wall that the web shot lights. */}
      <group ref={frame} position={LAB_PORTAL} visible={false}>
        <mesh material={built.steel}>
          <torusGeometry args={[LAB_RADIUS + 0.12, 0.09, 10, 72]} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} material={built.led} position={[Math.cos(a) * (LAB_RADIUS + 0.12), Math.sin(a) * (LAB_RADIUS + 0.12), 0.08]}>
              <boxGeometry args={[0.12, 0.12, 0.04]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
