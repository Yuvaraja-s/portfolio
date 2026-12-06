import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";
import { stations } from "./stations";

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

  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }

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
    vec3 col = mix(uColorB, uColorA, a.b);
    vec3 neb = col * clouds * 0.42 + uColorA * wisps * 0.45;
    float band = exp(-pow(d.y * 3.2 + sin(d.x * 2.0) * 0.3, 2.0));
    neb += col * band * 0.1;

    vec3 sp = d * 220.0;
    float h = hash(floor(sp));
    float star = 0.0;
    if (h > 0.985) {
      vec3 cpos = fract(sp) - 0.5;
      float tw = 0.6 + 0.4 * sin(uTime * (1.0 + h * 4.0) + h * 80.0);
      star = smoothstep(0.18, 0.0, length(cpos)) * tw * (h - 0.985) * 66.0;
    }

    vec3 base = vec3(0.012, 0.016, 0.03);
    gl_FragColor = vec4(base + neb * (0.75 + uWarp * 0.9) * uDim + vec3(star) * (0.6 + uDim * 0.4), 1.0);
  }
`;

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
const tmpAccent = new THREE.Color();

/** Moody second colour for each section: its edge colour pushed darker and cooler. */
function deep(c: THREE.Color) {
  return c.clone().offsetHSL(0.12, -0.1, -0.12).multiplyScalar(0.55);
}

/**
 * The sky: a camera-centred sphere painted with nebula clouds (baked once on
 * the GPU, then slowly churned) and twinkling stars. Its colours follow the
 * section you're on and it flares while the camera flies between sections.
 */
export default function Nebula() {
  const mesh = useRef<THREE.Mesh>(null);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const map = useMemo(() => bakeNebula(gl), [gl]);
  useEffect(() => () => map.dispose(), [map]);

  const palette = useMemo(
    () => stations.map((s) => ({ a: new THREE.Color(s.edge).multiplyScalar(0.9), b: deep(new THREE.Color(s.edge)) })),
    []
  );
  const uniforms = useMemo(
    () => ({
      uMap: { value: map.texture },
      uTime: { value: 0 },
      uColorA: { value: palette[0].a.clone() },
      uColorB: { value: palette[0].b.clone() },
      uWarp: { value: 0 },
      uDim: { value: 1 },
    }),
    [palette, map]
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const m = mesh.current;
    if (!m) return;
    m.position.copy(camera.position);
    const s = THREE.MathUtils.clamp(world.station, 0, stations.length - 1);
    const i0 = Math.floor(s);
    const i1 = Math.min(i0 + 1, stations.length - 1);
    const f = s - i0;
    tmpA.copy(palette[i0].a).lerp(palette[i1].a, f);
    tmpB.copy(palette[i0].b).lerp(palette[i1].b, f);
    if (world.accent) tmpA.lerp(tmpAccent.set(world.accent), 0.6);
    const k = 1 - Math.exp(-3 * delta);
    uniforms.uColorA.value.lerp(tmpA, k);
    uniforms.uColorB.value.lerp(tmpB, k);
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
