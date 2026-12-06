import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";

/** Soft cumulus puff painted from overlapping radial blobs. */
function cloudTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 55;
      const x = size / 2 + Math.cos(a) * r * 1.3;
      const y = size / 2 + Math.sin(a) * r * 0.6;
      const rad = 40 + Math.random() * 45;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, "rgba(255,255,255,0.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
  }
  return new THREE.CanvasTexture(canvas);
}

const vertex = /* glsl */ `
  varying vec2 vUv;
  varying float vFade;
  void main() {
    vUv = uv;
    // Billboard: keep each puff facing the camera, sized by its instance scale.
    vec4 center = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float s = length(instanceMatrix[0].xyz);
    center.xy += position.xy * s;
    float depth = -center.z;
    // Gone right at the lens (no white-out) and far away.
    vFade = smoothstep(3.0, 10.0, depth) * smoothstep(70.0, 35.0, depth);
    gl_Position = projectionMatrix * center;
  }
`;
const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vFade;
  void main() {
    float a = texture2D(uMap, vUv).a * uOpacity * vFade;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vec3(0.92, 0.95, 1.0), a);
  }
`;

/**
 * Clouds scattered along the flight path. They only show while the camera
 * is flying between sections, so every section change feels like a flight.
 */
export default function FlightClouds({ count = 60 }: { count?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const map = useMemo(cloudTexture, []);
  const uniforms = useMemo(() => ({ uMap: { value: map }, uOpacity: { value: 0 } }), [map]);
  useEffect(() => () => map.dispose(), [map]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      o.position.set(side * (2.5 + Math.random() * 12), (Math.random() - 0.5) * 9, 6 - (i / count) * 200 - Math.random() * 4);
      o.scale.setScalar(4 + Math.random() * 7);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count]);

  useFrame(() => {
    uniforms.uOpacity.value = 0.34 * THREE.MathUtils.smoothstep(world.warp, 0.4, 0.9) * (1 - world.reading);
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} />
    </instancedMesh>
  );
}
