import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";

/* ------------------------------------------------------------------ */
/* One-time bake: domain-warped fbm clouds into an equirect texture.   */
/* Channels: r = clouds, g = wisps, b = colour mix.                    */
/* ------------------------------------------------------------------ */

const NOISE = /* glsl */ `
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return v;
  }
`;

const bakeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const bakeFragment = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  void main() {
    // Equirect uv -> direction on the sphere.
    float lon = (vUv.x - 0.5) * 6.2831853;
    float lat = (vUv.y - 0.5) * 3.1415926;
    vec3 d = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
    vec3 q = d * 2.2;
    float w = fbm(q + fbm(q * 1.7) * 1.6);
    float clouds = smoothstep(0.35, 0.95, w);
    float wisps = pow(smoothstep(0.45, 1.0, fbm(d * 5.0 + 3.0)), 3.0);
    float mixc = smoothstep(0.3, 0.9, fbm(d * 1.3 + 4.0));
    gl_FragColor = vec4(clouds, wisps, mixc, 1.0);
  }
`;

function bakeNebula(gl: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(1024, 512, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
  });
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: bakeVertex, fragmentShader: bakeFragment, depthTest: false })
  );
  scene.add(quad);
  const cam = new THREE.Camera();
  const prev = gl.getRenderTarget();
  gl.setRenderTarget(target);
  gl.render(scene, cam);
  gl.setRenderTarget(prev);
  quad.geometry.dispose();
  (quad.material as THREE.Material).dispose();
  return target;
}

/* ------------------------------------------------------------------ */
/* Per-frame sky: samples the bake, slowly turning, plus cheap stars.  */
/* ------------------------------------------------------------------ */

const vertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uWarp;
  uniform float uDim;
  varying vec3 vDir;

  vec4 sampleSky(vec3 d, float turn) {
    float c = cos(turn), s = sin(turn);
    d = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
    vec2 uv = vec2(atan(d.x, d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415926 + 0.5);
    return texture2D(uMap, uv);
  }

  void main() {
    vec3 d = normalize(vDir);
    // Two layers turning at different speeds give the clouds a slow churn.
    vec4 a = sampleSky(d, uTime * 0.006);
    vec4 b = sampleSky(d.zyx, -uTime * 0.004 + 1.7);
    float clouds = mix(a.r, b.r, 0.35);
    float wisps = max(a.g, b.g * 0.7);
    // A faint, cool haze: just enough to give the black some depth.
    vec3 col = mix(uColorB, uColorA, a.b);
    vec3 neb = col * clouds * 0.09 + uColorA * wisps * 0.06;
    // A soft milky band across the sky, like looking along a galaxy's disc.
    float band = exp(-pow(d.y * 2.6 + sin(d.x * 1.6) * 0.25, 2.0));
    neb += uColorA * band * 0.035 * (0.6 + clouds);

    vec3 base = vec3(0.008, 0.007, 0.006);
    gl_FragColor = vec4(base + neb * (0.8 + uWarp * 0.7) * uDim, 1.0);
  }
`;

/** One cool palette for the whole trip: deep blue haze with an ice-blue lift. */
const HAZE_A = new THREE.Color("#7a5426");
const HAZE_B = new THREE.Color("#120c06");

/**
 * The sky: a camera-centred sphere painted with a faint blue haze (baked once
 * on the GPU, then slowly churned). It brightens a little while the camera
 * flies between sections. Stars live in Starfield, in real 3D.
 */
export default function Nebula() {
  const mesh = useRef<THREE.Mesh>(null);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const map = useMemo(() => bakeNebula(gl), [gl]);
  useEffect(() => () => map.dispose(), [map]);

  const uniforms = useMemo(
    () => ({
      uMap: { value: map.texture },
      uTime: { value: 0 },
      uColorA: { value: HAZE_A.clone() },
      uColorB: { value: HAZE_B.clone() },
      uWarp: { value: 0 },
      uDim: { value: 1 },
    }),
    [map]
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const m = mesh.current;
    if (!m) return;
    m.position.copy(camera.position);
    uniforms.uTime.value += delta;
    uniforms.uWarp.value = world.warp;
    uniforms.uDim.value = 1 - 0.45 * world.reading;
  });

  return (
    <mesh ref={mesh} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[120, 48, 32]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        depthTest={false}
        fog={false}
      />
    </mesh>
  );
}
