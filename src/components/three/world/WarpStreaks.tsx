import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";

const vertex = /* glsl */ `
  attribute float aEnd;
  attribute float aSeed;
  uniform float uWarp;
  uniform float uTime;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // The tail stretches away from the lens: streaks race toward the vanishing point.
    float len = uWarp * (4.0 + aSeed * 10.0);
    mv.xyz += normalize(mv.xyz) * len * aEnd;
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;
    vAlpha = (1.0 - aEnd) * smoothstep(70.0, 8.0, depth) * smoothstep(1.0, 4.0, depth) * smoothstep(0.05, 0.4, uWarp);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(uColor, vAlpha);
  }
`;

/** Hyperspace streaks that only appear while the camera flies between sections. */
export default function WarpStreaks({ count = 900 }: { count?: number }) {
  const material = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 6);
    const end = new Float32Array(count * 2);
    const seed = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      // A tube around the camera's flight path, clear of the very centre.
      const ang = Math.random() * Math.PI * 2;
      const r = 3 + Math.pow(Math.random(), 0.6) * 30;
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r * 0.6;
      const z = 12 - Math.random() * 215;
      pos.set([x, y, z, x, y, z], i * 6);
      end.set([0, 1], i * 2);
      const s = Math.random();
      seed.set([s, s], i * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({ uWarp: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color("#d0f3e3") } }),
    []
  );

  useFrame((_, delta) => {
    const m = material.current;
    if (!m) return;
    m.uniforms.uTime.value += delta;
    // Streaks are strongest at full flight speed and during the tour's warps.
    const target = Math.max(world.warp, world.touring ? world.warp * 1.3 : 0);
    m.uniforms.uWarp.value += (target - m.uniforms.uWarp.value) * Math.min(1, delta * 8);
  });

  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  );
}
