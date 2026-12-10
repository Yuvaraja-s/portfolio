import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { depthNorm } from "./depth";
import { stormTarget, WAVES_GLSL } from "./Ocean";
import { HORIZON, MOON_COLOR, MOON_DIR, NOISE_GLSL, OUTPUT_GLSL, WATER_Y, ZENITH } from "./seaTheme";
import { band, grade } from "./waterGrade";

const SIZE = 220;

const vertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${WAVES_GLSL}
  void main() {
    vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
    vWorld = waves(p, vNormal);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uWater;
  uniform float uFade;
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${NOISE_GLSL}
  void main() {
    // Ripples on top of the swell, so the window edge and the moon shimmer.
    vec2 uv = vWorld.xz * 0.3 + uTime * 0.2;
    float n0 = vnoise(uv), nx = vnoise(uv + vec2(0.3, 0.0)), nz = vnoise(uv + vec2(0.0, 0.3));
    vec3 n = normalize(vNormal + vec3(n0 - nx, 0.0, n0 - nz) * 1.4);

    vec3 v = normalize(vWorld - cameraPosition); // looking up at the surface
    float c = dot(v, n);
    // Snell's window: light from the air reaches the eye only within ~48.6° of
    // the surface normal; outside it the surface mirrors the water below.
    float k = 1.0 - 1.33 * 1.33 * (1.0 - c * c);
    float window = smoothstep(0.0, 0.12, k);
    vec3 r = refract(v, -n, 1.33);

    vec3 sky = mix(uHorizon, uZenith, pow(clamp(r.y, 0.0, 1.0), 0.6)) * 3.2;
    float m = max(dot(r, uMoon), 0.0);
    sky += uMoonColor * (pow(m, 120.0) * 1.0 + pow(m, 14.0) * 0.1);
    vec3 mirror = uWater * (1.12 + 0.2 * n0);
    vec3 col = mix(mirror, sky, window);
    col += vec3(0.5, 0.58, 0.66) * smoothstep(0.12, 0.0, abs(k - 0.06)) * 0.12; // bright rim of the window

    float d = distance(cameraPosition, vWorld);
    col = mix(col, uWater, smoothstep(6.0, 60.0, d)); // melts into the water well before its edge
    col = mix(col, uWater, uFade);
    ${OUTPUT_GLSL}
  }
`;

/** Gone by the stack (−200 m): the surface is too far above to see. */
const FADE_FROM = depthNorm(-60);
const FADE_TO = depthNorm(-200);

/**
 * The underside of the sea, looking up from below: the night sky and a
 * wave-smeared moon inside Snell's window, the water mirrored outside it.
 */
export default function SurfaceBelow({ compact = false }: { compact?: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const seg = compact ? 96 : 160;
  const step = SIZE / seg;

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [seg]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStorm: { value: 1 },
      uMoon: { value: MOON_DIR },
      uMoonColor: { value: MOON_COLOR },
      uHorizon: { value: HORIZON },
      uZenith: { value: ZENITH },
      uWater: { value: new THREE.Color() },
      uFade: { value: 0 },
    }),
    []
  );

  useFrame(({ camera, clock }) => {
    // Same swell as Ocean every frame, so the two sides meet when the camera crosses.
    uniforms.uStorm.value = THREE.MathUtils.lerp(uniforms.uStorm.value, stormTarget(), 0.08);
    const mesh = ref.current;
    if (!mesh) return;
    const fade = band(grade.norm, FADE_FROM, FADE_TO);
    // From just above the surface too: crests rise over a camera at the water line.
    mesh.visible = camera.position.y < WATER_Y + 4 && fade < 1;
    if (!mesh.visible) return;
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uWater.value.copy(grade.display);
    uniforms.uFade.value = fade;
    mesh.position.set(Math.round(camera.position.x / step) * step, WATER_Y, Math.round(camera.position.z / step) * step);
  });

  return (
    <mesh ref={ref} geometry={geometry} frustumCulled={false}>
      {/* Back faces only: the faces a ray from the water reaches first. Ocean draws the front faces. */}
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} side={THREE.BackSide} />
    </mesh>
  );
}
