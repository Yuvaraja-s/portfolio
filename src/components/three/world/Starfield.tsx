import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPx;
  uniform float uWarp;
  uniform float uDim;
  uniform vec2 uPointer;
  uniform float uAspect;
  uniform vec3 uShock; // xy: NDC origin, z: age in seconds
  varying vec3 vColor;
  varying float vAlpha;

  vec2 away(vec2 ndc, vec2 from, out float dist) {
    vec2 v = ndc - from;
    v.x *= uAspect;
    dist = length(v);
    vec2 dir = dist > 1e-4 ? v / dist : vec2(0.0);
    dir.x /= uAspect;
    return dir;
  }

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;

    // Stars part around the cursor; a click sends a ring through them.
    vec2 ndc = gl_Position.xy / gl_Position.w;
    float near = smoothstep(60.0, 6.0, depth); // only nearby stars react much
    float dp;
    vec2 dirP = away(ndc, uPointer, dp);
    ndc += dirP * smoothstep(0.28, 0.0, dp) * 0.06 * near;
    float ring = 0.0;
    if (uShock.z < 2.2) {
      float ds;
      vec2 dirS = away(ndc, uShock.xy, ds);
      ring = exp(-pow((ds - uShock.z * 1.5) * 6.0, 2.0)) * (1.0 - uShock.z / 2.2);
      ndc += dirS * ring * 0.22 * smoothstep(110.0, 4.0, depth); // the shockwave reaches far stars too
    }
    gl_Position.xy = ndc * gl_Position.w;

    float twinkle = 0.75 + 0.35 * sin(uTime * (0.6 + aSeed * 2.4) + aSeed * 60.0);
    // Perspective size: near stars are bigger and brighter, so depth reads instantly.
    gl_PointSize = clamp(aSize * uPx * (1.0 + uWarp * 0.6) * (30.0 / depth), 1.0, 9.0 * uPx);
    vColor = aColor;
    vAlpha = twinkle * uDim * (1.0 + ring * 5.0)
      * smoothstep(1.5, 4.0, depth)              // fade out right at the lens
      * (0.35 + 0.65 * smoothstep(130.0, 20.0, depth)); // distant stars stay faint
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    // Crisp core with a tiny halo: reads as a star, not a blob.
    float core = smoothstep(0.22, 0.0, d);
    float halo = smoothstep(0.5, 0.1, d) * 0.25;
    float a = (core + halo) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * (0.8 + core * 0.6), a);
  }
`;

const STAR_COLORS = ["#ffffff", "#f2f4f7", "#f2f4f7", "#eef2f7", "#d9dee6", "#ffffff", "#ffffff"];

/**
 * Real 3D star field spread along the whole flight path. As the camera
 * moves, near stars sweep past and far ones barely move: that parallax is
 * what makes the space read as deep.
 */
export default function Starfield({ count = 4000 }: { count?: number }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const material = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // A wide tube around the camera path, kept clear of the very centre.
      const ang = Math.random() * Math.PI * 2;
      const r = 4 + Math.pow(Math.random(), 0.7) * 70;
      pos[i * 3] = Math.cos(ang) * r;
      pos[i * 3 + 1] = Math.sin(ang) * r * 0.6;
      pos[i * 3 + 2] = 20 - Math.random() * 250;
      c.set(STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)]);
      col.set([c.r, c.g, c.b], i * 3);
      // Mostly tiny stars, a few bright ones.
      size[i] = 0.8 + Math.pow(Math.random(), 6) * 3.4;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPx: { value: dpr },
      uWarp: { value: 0 },
      uDim: { value: 1 },
      uPointer: { value: new THREE.Vector2(9, 9) },
      uAspect: { value: 1 },
      uShock: { value: new THREE.Vector3(0, 0, 99) },
    }),
    [dpr]
  );

  useFrame((_, delta) => {
    const m = material.current;
    if (!m) return;
    const u = m.uniforms;
    u.uTime.value += delta;
    u.uWarp.value = world.warp;
    u.uDim.value = 1 - 0.35 * world.reading;
    u.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight);
    const px = world.touring ? 9 : world.pointer.x;
    const py = world.touring ? 9 : world.pointer.y;
    u.uPointer.value.x += (px - u.uPointer.value.x) * 0.15;
    u.uPointer.value.y += (py - u.uPointer.value.y) * 0.15;
    u.uShock.value.set(world.shock.x, world.shock.y, (performance.now() - world.shock.at) / 1000);
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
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
  );
}
