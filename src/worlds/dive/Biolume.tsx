import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { stations } from "./stations";
import { band, grade } from "./waterGrade";

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPx;
  uniform float uOpacity;
  uniform float uStir;
  uniform vec2 uPointer;
  uniform float uAspect;
  varying float vAlpha;
  varying float vHot;
  varying float vTint;

  void main() {
    vec3 p = position + vec3(sin(uTime * 0.21 + aSeed * 30.0), cos(uTime * 0.17 + aSeed * 20.0), 0.0) * 0.4;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;

    // Specks part around the cursor and flare while it moves through them.
    vec2 ndc = gl_Position.xy / gl_Position.w;
    vec2 v = ndc - uPointer;
    v.x *= uAspect;
    float dp = length(v);
    vec2 dir = dp > 1e-4 ? v / dp : vec2(0.0);
    dir.x /= uAspect;
    float near = smoothstep(50.0, 6.0, depth);
    ndc += dir * smoothstep(0.3, 0.0, dp) * 0.07 * near;
    gl_Position.xy = ndc * gl_Position.w;

    float hot = smoothstep(0.32, 0.0, dp) * uStir * near;
    float pulse = 0.45 + 0.55 * sin(uTime * (0.35 + aSeed * 0.9) + aSeed * 50.0);
    gl_PointSize = clamp(aSize * uPx * (1.0 + hot * 1.2) * (28.0 / depth), 1.0, 8.0 * uPx);
    vAlpha = uOpacity * (pulse * 0.7 + hot * 1.4) * smoothstep(1.5, 4.0, depth) * (1.0 - smoothstep(40.0, 70.0, depth));
    vHot = hot;
    vTint = aSeed;
  }
`;

const fragment = /* glsl */ `
  varying float vAlpha;
  varying float vHot;
  varying float vTint;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.2, 0.0, d);
    float halo = smoothstep(0.5, 0.08, d) * 0.35;
    float a = (core + halo) * vAlpha;
    if (a < 0.01) discard;
    // Cold aqua with a few pale ones; flaring specks run whiter.
    vec3 col = mix(vec3(0.38, 0.82, 0.86), vec3(0.78, 0.86, 0.92), step(0.8, vTint));
    gl_FragColor = vec4(mix(col, vec3(0.92, 0.97, 1.0), vHot * 0.6), a);
    #include <colorspace_fragment>
  }
`;

/** First stop with specks (the stack) to the last (the seabed). */
const FROM = 3;
const TO = 7;

/** Bioluminescent specks in the deep, along the camera's path. */
export default function Biolume({ count = 1400 }: { count?: number }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const points = useRef<THREE.Points>(null);
  const last = useRef({ x: 0, y: 0 });

  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const s = FROM + Math.floor(Math.random() * (TO - FROM));
      const t = Math.random();
      const a = stations[s].pos;
      const b = stations[s + 1].pos;
      const ang = Math.random() * Math.PI * 2;
      const r = 3 + Math.pow(Math.random(), 0.8) * 26;
      pos.set(
        [
          a[0] + (b[0] - a[0]) * t + Math.cos(ang) * r,
          a[1] + (b[1] - a[1]) * t + Math.sin(ang) * r * 0.55,
          a[2] + (b[2] - a[2]) * t + (Math.random() - 0.5) * 12,
        ],
        i * 3
      );
      size[i] = 0.7 + Math.pow(Math.random(), 5) * 2.6;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPx: { value: dpr },
      uOpacity: { value: 0 },
      uStir: { value: 0 },
      uPointer: { value: new THREE.Vector2(9, 9) },
      uAspect: { value: 1 },
    }),
    [dpr]
  );

  useFrame((_, delta) => {
    const p = points.current;
    if (!p) return;
    const o = grade.under * band(grade.norm, 0.55, 0.78);
    p.visible = o > 0.001;
    if (!p.visible) return;
    const u = uniforms;
    u.uTime.value += delta;
    u.uOpacity.value = o;
    u.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight);
    const px = world.touring ? 9 : world.pointer.x;
    const py = world.touring ? 9 : world.pointer.y;
    // Pointer speed (screen heights per second) drives the flare, then it settles.
    const jump = Math.hypot(px - last.current.x, py - last.current.y);
    const speed = jump > 1.5 ? 0 : jump / Math.max(delta, 1 / 120); // a jump (tour start/end) is not a stir
    last.current.x = px;
    last.current.y = py;
    u.uStir.value += (Math.min(1, world.touring ? 0 : speed * 0.6) - u.uStir.value) * Math.min(1, delta * 4);
    u.uPointer.value.x += (px - u.uPointer.value.x) * 0.15;
    u.uPointer.value.y += (py - u.uPointer.value.y) * 0.15;
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
