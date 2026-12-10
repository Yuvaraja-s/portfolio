import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { HORIZON, MOON_COLOR, MOON_DIR, NOISE_GLSL, ZENITH, OUTPUT_GLSL } from "./seaTheme";
import { grade } from "./waterGrade";
import { skyLift } from "./deep";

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
  uniform vec3 uWater;
  uniform float uUnder;
  uniform float uLift;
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
    col += vec3(0.85, 0.9, 0.98) * glow * 0.16 * (1.0 - c * 0.5);

    // Clouds: ink bodies with pale silver edges  near the moon.
    vec3 cloud = mix(vec3(0.022, 0.026, 0.034), vec3(0.06, 0.068, 0.085), smoothstep(0.0, 0.3, d.y));
    float rim = smoothstep(0.2, 0.7, c) * (1.0 - smoothstep(0.7, 1.0, c));
    cloud += vec3(0.52, 0.56, 0.62) * (pow(m, 14.0) * 0.55 + glow * 0.35) * (0.35 + rim);
    col = mix(col, cloud, c * 0.92);

    col *= uLift; // a little brighter once surfaced at the end

    // Under the surface the sky melts into the water colour.
    col = mix(col, uWater, uUnder);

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
      uWater: { value: new THREE.Color() },
      uUnder: { value: 0 },
      uLift: { value: 1 },
    }),
    []
  );

  useFrame(({ camera, clock }) => {
    const m = ref.current;
    if (!m) return;
    m.visible = world.under < 1;
    m.position.copy(camera.position);
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uWater.value.copy(grade.display);
    uniforms.uUnder.value = world.under;
    uniforms.uLift.value = skyLift(world.station);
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
