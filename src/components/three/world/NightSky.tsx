import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HORIZON, MOON_COLOR, MOON_DIR, NOISE_GLSL, ZENITH, OUTPUT_GLSL } from "./seaTheme";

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
  uniform vec3 uMoonColor;
  uniform float uTime;
  varying vec3 vDir;
  ${NOISE_GLSL}
  void main() {
    vec3 d = normalize(vDir);
    float up = smoothstep(-0.05, 0.7, d.y);
    vec3 col = mix(uHorizon, uZenith, pow(up, 0.6));

    float m = max(dot(d, uMoon), 0.0);
    float glow = pow(m, 30.0);

    // Storm clouds on a dome above, drifting slowly.
    vec2 uv = d.xz / (max(d.y, 0.0) + 0.18) * 0.9;
    uv += vec2(uTime * 0.012, uTime * 0.004);
    float c = fbm(uv * 1.3);
    c = smoothstep(0.38, 0.78, c + 0.12 * fbm(uv * 4.0 - uTime * 0.02));
    c *= smoothstep(-0.02, 0.12, d.y);

    // Moon disc and halo, partly veiled where the clouds pass over it.
    float disc = smoothstep(0.99935, 0.99965, m);
    col = mix(col, uMoonColor, disc * (1.0 - c * 0.5)); // painted, not added: dim yellow reads olive
    col += vec3(0.92, 0.9, 0.86) * glow * 0.1 * (1.0 - c * 0.5);

    // Clouds: ink bodies with pale silver edges (dim yellow reads olive) near the moon.
    vec3 cloud = mix(vec3(0.03, 0.024, 0.022), vec3(0.075, 0.06, 0.055), smoothstep(0.0, 0.3, d.y));
    float rim = smoothstep(0.2, 0.7, c) * (1.0 - smoothstep(0.7, 1.0, c));
    cloud += vec3(0.5, 0.49, 0.47) * (pow(m, 14.0) * 0.55 + glow * 0.35) * (0.35 + rim);
    col = mix(col, cloud, c * 0.92);

    ${OUTPUT_GLSL}
  }
`;

/**
 * A storm sky that travels with the camera: low cloud bands, a bright moon
 * breaking through them and a pale haze on the horizon.
 */
export default function NightSky() {
  const ref = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uHorizon: { value: HORIZON },
      uZenith: { value: ZENITH },
      uMoon: { value: MOON_DIR },
      uMoonColor: { value: MOON_COLOR },
      uTime: { value: 0 },
    }),
    []
  );

  useFrame(({ camera, clock }) => {
    ref.current?.position.copy(camera.position);
    uniforms.uTime.value = clock.elapsedTime;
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
