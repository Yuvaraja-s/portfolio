import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HORIZON, MOON_DIR } from "./Mountains3D";

const vertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uMoon;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    // Clean night gradient: a lighter band at the horizon up to deep midnight.
    float up = smoothstep(-0.08, 0.65, d.y);
    vec3 col = mix(uHorizon, uZenith, pow(up, 0.7));
    // The moon: a crisp disc in a wide, soft halo.
    float m = dot(d, uMoon);
    col += vec3(0.86, 0.92, 1.0) * smoothstep(0.9993, 0.9996, m);
    col += vec3(0.35, 0.55, 1.0) * pow(max(m, 0.0), 60.0) * 0.35;
    col += vec3(0.25, 0.4, 0.9) * pow(max(m, 0.0), 8.0) * 0.08;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * A sky dome that travels with the camera: midnight overhead, a soft glow on
 * the horizon behind the mountains, and the moon that lights them.
 */
export default function NightSky() {
  const ref = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uHorizon: { value: HORIZON },
      uZenith: { value: new THREE.Color("#02060f") },
      uMoon: { value: MOON_DIR },
    }),
    []
  );

  useFrame(({ camera }) => {
    ref.current?.position.copy(camera.position);
  });

  return (
    <mesh ref={ref} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[150, 48, 24]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
