import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { grade } from "./waterGrade";

const vertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uPx;
  uniform float uOpacity;
  uniform vec3 uBox;
  varying float vAlpha;

  void main() {
    // Each speck sinks slowly and sways; positions wrap in a box that travels
    // with the camera, so the snow never runs out and still shows parallax.
    vec3 p = position;
    p.y -= uTime * (0.18 + aSeed * 0.3);
    p.x += sin(uTime * 0.31 + aSeed * 20.0) * 0.5;
    p.z += cos(uTime * 0.23 + aSeed * 13.0) * 0.5;
    vec3 rel = mod(p - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5;
    vec4 mv = viewMatrix * vec4(cameraPosition + rel, 1.0);
    gl_Position = projectionMatrix * mv;
    float d = -mv.z;

    gl_PointSize = clamp((0.5 + aSeed * 1.3) * uPx * 26.0 / max(d, 0.5), 1.0, 5.0 * uPx);
    vec3 e = abs(rel) / uBox;
    float edge = 1.0 - smoothstep(0.36, 0.5, max(max(e.x, e.y), e.z)); // no pop where specks wrap
    vAlpha = uOpacity * edge * smoothstep(0.5, 2.0, d) * (0.3 + 0.7 * aSeed);
  }
`;

const fragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5)) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.72, 0.78, 0.84), a);
    #include <colorspace_fragment>
  }
`;

const BOX = new THREE.Vector3(36, 22, 36);

/** Marine snow: pale specks drifting down through the whole dive. */
export default function MarineSnow({ count = 1200 }: { count?: number }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const points = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([(Math.random() - 0.5) * BOX.x, (Math.random() - 0.5) * BOX.y, (Math.random() - 0.5) * BOX.z], i * 3);
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uPx: { value: dpr }, uOpacity: { value: 0 }, uBox: { value: BOX } }),
    [dpr]
  );

  useFrame((_, delta) => {
    const p = points.current;
    if (!p) return;
    const o = grade.under * (0.6 - 0.25 * grade.norm);
    p.visible = o > 0.001;
    uniforms.uTime.value += delta;
    uniforms.uOpacity.value = o;
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  );
}
