import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { HAZE_GLSL, HORIZON, MOON_COLOR, MOON_DIR, NOISE_GLSL, WATER_Y, ZENITH, OUTPUT_GLSL } from "./seaTheme";

const SIZE = 260;

/*
 * Gerstner waves: each wave is (direction x, direction z, steepness, wavelength).
 * Points move in circles, so crests sharpen and troughs flatten like real swell.
 * Shared with SurfaceBelow so the underside moves with the same waves; needs
 * the uniforms uTime and uStorm.
 */
export const WAVES_GLSL = /* glsl */ `
  uniform float uTime;
  uniform float uStorm;

  vec3 gerstner(vec4 w, vec3 p, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.28318 / w.w;
    float c = sqrt(9.8 / k);
    vec2 d = normalize(w.xy);
    float s = w.z * uStorm;
    float f = k * (dot(d, p.xz) - c * uTime);
    float a = s / k;
    float sf = sin(f);
    float cf = cos(f);
    tangent += vec3(-d.x * d.x * s * sf, d.x * s * cf, -d.x * d.y * s * sf);
    binormal += vec3(-d.x * d.y * s * sf, d.y * s * cf, -d.y * d.y * s * sf);
    return vec3(d.x * a * cf, a * sf, d.y * a * cf);
  }

  /** The displaced surface point for a flat world point p, and its (upward) normal. */
  vec3 waves(vec3 p, out vec3 normal) {
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 q = p;
    q += gerstner(vec4(1.0, 0.55, 0.26, 42.0), p, tangent, binormal);
    q += gerstner(vec4(-0.35, 1.0, 0.24, 26.0), p, tangent, binormal);
    q += gerstner(vec4(0.75, -0.8, 0.2, 16.0), p, tangent, binormal);
    q += gerstner(vec4(-0.9, -0.25, 0.16, 10.0), p, tangent, binormal);
    q += gerstner(vec4(0.3, 0.95, 0.12, 7.0), p, tangent, binormal);
    normal = normalize(cross(binormal, tangent));
    return q;
  }
`;

/** How hard the sea heaves: a little harder while the camera flies between sections. */
export const stormTarget = () => 1 + world.warp * 0.35;

const vertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;
  ${WAVES_GLSL}

  void main() {
    vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 q = waves(p, vNormal);
    vHeight = q.y - p.y;
    vWorld = q;
    gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;
  ${NOISE_GLSL}
  ${HAZE_GLSL}
  float chop(vec2 p) {
    p = p * 0.35 + uTime * 0.25;
    return vnoise(p) * 0.65 + vnoise(p * 2.1 + 3.7) * 0.35;
  }
  void main() {
    // Fine chop on top of the swell, from two scrolling noise layers.
    vec2 uv = vWorld.xz;
    float e = 0.35;
    float n0 = chop(uv);
    float nx = chop(uv + vec2(e, 0.0));
    float nz = chop(uv + vec2(0.0, e));
    vec3 n = normalize(vNormal + vec3(n0 - nx, 0.0, n0 - nz) * 1.6);

    vec3 v = normalize(cameraPosition - vWorld);
    float d = distance(cameraPosition, vWorld);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);

    vec3 r = reflect(-v, n);
    vec3 skyRefl = mix(uHorizon, uZenith, clamp(r.y * 1.8, 0.0, 1.0));
    vec3 deep = vec3(0.012, 0.015, 0.02);
    vec3 col = mix(deep, skyRefl, 0.08 + 0.55 * fres);

    // Light through the crests: cold steel where the water stands tall.
    float crest = smoothstep(0.6, 3.2, vHeight);
    col += vec3(0.05, 0.062, 0.08) * crest;

    // Foam: streaks on the steep crests, broken up by noise.
    vec2 sp = uv * vec2(0.9, 0.35) + vec2(uTime * 0.18, -uTime * 0.08);
    float streak = vnoise(sp) * 0.6 + vnoise(sp * 2.3) * 0.4;
    float foam = smoothstep(1.7, 3.4, vHeight + streak * 1.6) * smoothstep(0.35, 0.75, streak + 0.25);
    col = mix(col, vec3(0.5, 0.54, 0.6), foam * 0.5);

    // The moon's silver path across the water.
    float m = max(dot(r, uMoon), 0.0);
    col += uMoonColor * (pow(m, 260.0) * 0.7 + pow(m, 40.0) * 0.12) + vec3(0.5, 0.55, 0.62) * pow(m, 8.0) * 0.04;

    col = applyHaze(col, uHorizon, d);
    ${OUTPUT_GLSL}
  }
`;

/**
 * A stormy moonlit sea under the whole flight path. The mesh follows the
 * camera; the waves are computed in world space, so they never slide.
 */
export default function Ocean({ compact = false }: { compact?: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const seg = compact ? 160 : 256;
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
    }),
    []
  );

  useFrame(({ camera, clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uStorm.value = THREE.MathUtils.lerp(uniforms.uStorm.value, stormTarget(), 0.08);
    const mesh = ref.current;
    if (!mesh) return;
    // Its top side only: from below, stray steep crests would show as black streaks.
    mesh.visible = world.under < 1;
    mesh.position.set(
      Math.round(camera.position.x / step) * step,
      WATER_Y,
      Math.round((camera.position.z - SIZE * 0.35) / step) * step
    );
  });

  return (
    <mesh ref={ref} geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
    </mesh>
  );
}
