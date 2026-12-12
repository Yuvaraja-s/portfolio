import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sense } from "../../components/hud/useSpiderSense";
import { world } from "../../lib/world";
import { lightningAt } from "./weather";

const OBSIDIAN = new THREE.Color("#08090c");
const FOG_BASE = new THREE.Color("#0d0a0f");
const FLASH = new THREE.Color(0.75, 0.8, 1);
const LIGHTNING_SEED = 11;

/**
 * Height fog for every material in the city: the usual distance fog, thinned
 * with height above the street (to 45 % at 160 m), so tower tops stand out of
 * a street-level mist. Patched into three's shared fog chunks once.
 */
function patchHeightFog() {
  const C = THREE.ShaderChunk;
  if (C.fog_fragment.includes("vFogHeight")) return;
  C.fog_pars_vertex = C.fog_pars_vertex.replace("varying float vFogDepth;", "varying float vFogDepth;\n\tvarying float vFogHeight;");
  // World height from the view-space position: w = Rᵀ (v − t).
  C.fog_vertex = C.fog_vertex.replace("vFogDepth = - mvPosition.z;", "vFogDepth = - mvPosition.z;\n\tvFogHeight = ( ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ) ).y;");
  C.fog_pars_fragment = C.fog_pars_fragment.replace("varying float vFogDepth;", "varying float vFogDepth;\n\tvarying float vFogHeight;");
  C.fog_fragment = C.fog_fragment.replace(
    "float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );",
    "float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );\n\t\tfogFactor *= mix( 1.0, 0.45, smoothstep( 10.0, 160.0, vFogHeight ) );",
  );
}
patchHeightFog();

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const skyFragment = /* glsl */ `
  uniform vec3 top;
  uniform vec3 glow;
  uniform float flash;
  varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y, -0.2, 1.0);
    vec3 c = mix(glow, top, smoothstep(-0.05, 0.45, h));
    c += vec3(0.55, 0.6, 0.8) * flash * (0.35 + 0.65 * smoothstep(0.0, 0.5, h));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

const cloudVertex = /* glsl */ `
  varying vec2 vXZ;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vXZ = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const cloudFragment = /* glsl */ `
  uniform float time;
  uniform float storm;
  uniform float flash;
  uniform vec3 under;
  varying vec2 vXZ;
  float h(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y); }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
  void main() {
    vec2 p = vXZ / 260.0 + vec2(time * 0.006, time * 0.002);
    float d = smoothstep(0.38 - storm * 0.12, 0.85, fbm(p));
    float r = length(vXZ);
    float lit = exp(-r / 900.0); // the city below lights the cloud bases
    vec3 c = mix(vec3(0.03, 0.025, 0.035), under, lit * (0.55 + 0.45 * fbm(p * 2.7 + 3.1)));
    c += vec3(0.7, 0.75, 1.0) * flash * (0.4 + 0.6 * d);
    float a = d * smoothstep(1700.0, 700.0, r) * 0.9;
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }`;

const rainVertex = /* glsl */ `
  attribute vec3 aSeed;
  uniform float time;
  uniform vec3 box;
  uniform vec3 wind;
  uniform float len;
  uniform vec3 hero;
  uniform float sense;
  varying float vFade;
  varying float vWarm;
  void main() {
    // Each drop falls through a box that follows the camera, wrapping so it stays put in the world.
    vec3 fall = vec3(wind.x, -1.0, wind.z) * (14.0 + aSeed.y * 6.0);
    vec3 p = aSeed * box + fall * time;
    p = cameraPosition + (fract((p - cameraPosition) / box) - 0.5) * box;
    vec3 dir = normalize(fall);
    // The sixth sense: within 4 m of the hero's head the rain bends away from them.
    vec3 off = p - hero;
    float dd = length(off);
    if (sense > 0.0 && dd < 4.0) {
      vec3 out_ = normalize(vec3(off.x, 0.0, off.z) + vec3(1e-4, 0.0, 0.0));
      float k = 1.0 - dd / 4.0;
      p += out_ * k * k * 2.5 * sense;
      dir = normalize(dir + out_ * k * 1.6 * sense);
    }
    vec3 toCam = normalize(cameraPosition - p);
    vec3 side = normalize(cross(dir, toCam));
    vec3 pos = p + side * position.x * 0.012 + dir * position.y * len;
    // Fade out towards the box's edge, and right at the lens, where a streak would be a bar.
    float d = length(p - cameraPosition);
    vFade = (1.0 - smoothstep(2.0, box.x * 0.5, d)) * smoothstep(1.2, 4.0, d);
    vWarm = aSeed.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
  }`;
const rainFragment = /* glsl */ `
  uniform float flash;
  varying float vFade;
  varying float vWarm;
  void main() {
    vec3 c = mix(vec3(0.45, 0.5, 0.62), vec3(0.95, 0.62, 0.4), step(0.7, vWarm)); // window glow catches some
    c += vec3(0.6, 0.65, 0.9) * flash;
    gl_FragColor = vec4(c, 0.26 * vFade);
  }`;

/**
 * The city's sky and weather from the choreography's state: the sky dome,
 * a cloud layer lit from below by the streets, GPU rain in a box round the
 * camera (count = tier maximum × rain), height fog, the tinted key light,
 * and lightning that lights the clouds, sky, fog, rain and a flash light.
 */
export default function Weather({ rain, sky = true }: { rain: number; sky?: boolean }) {
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null);
  const flashLight = useRef<THREE.DirectionalLight>(null);

  const built = useMemo(() => {
    const sky = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { top: { value: OBSIDIAN.clone() }, glow: { value: new THREE.Color("#3a1216") }, flash: { value: 0 } },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    });
    const clouds = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      uniforms: { time: { value: 0 }, storm: { value: 0 }, flash: { value: 0 }, under: { value: new THREE.Color("#5a1e16") } },
      vertexShader: cloudVertex,
      fragmentShader: cloudFragment,
    });
    // Rain: one streak quad, instanced.
    const quad = new THREE.InstancedBufferGeometry();
    quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    const seeds = new Float32Array(Math.max(1, rain) * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    quad.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 3));
    quad.instanceCount = 0;
    const drops = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { time: { value: 0 }, box: { value: new THREE.Vector3(46, 30, 46) }, wind: { value: new THREE.Vector3(0.08, 0, 0.04) }, len: { value: 0.75 }, flash: { value: 0 }, hero: { value: new THREE.Vector3() }, sense: { value: 0 } },
      vertexShader: rainVertex,
      fragmentShader: rainFragment,
    });
    const rainMesh = new THREE.Mesh(quad, drops);
    rainMesh.frustumCulled = false;
    rainMesh.renderOrder = 2;
    return { sky, clouds, drops, quad, rainMesh, fog: new THREE.FogExp2(FOG_BASE.getHex(), 0.004), fogColor: new THREE.Color() };
  }, [rain]);

  useEffect(() => {
    const before = scene.fog;
    scene.fog = built.fog;
    return () => {
      scene.fog = before;
      world.flash = 0;
      built.sky.dispose();
      built.clouds.dispose();
      built.drops.dispose();
      built.quad.dispose();
    };
  }, [built, scene]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const w = world.scene?.weather;
    const rainK = w?.rain ?? 1, storm = w?.storm ?? 0;
    const flash = world.scene?.set === 0 ? lightningAt(t, storm, LIGHTNING_SEED) : 0;

    world.flash = flash;
    built.fog.density = w?.fog ?? 0.004;
    built.fog.color.copy(FOG_BASE).lerp(FLASH, flash * 0.35);
    built.sky.uniforms.flash.value = flash;
    built.clouds.uniforms.time.value = t;
    built.clouds.uniforms.storm.value = storm;
    built.clouds.uniforms.flash.value = flash;
    built.drops.uniforms.time.value = t;
    built.drops.uniforms.flash.value = flash;
    built.drops.uniforms.hero.value.copy(sense.head);
    built.drops.uniforms.sense.value = world.sense;
    built.drops.uniforms.wind.value.set(0.08 + storm * 0.25, 0, 0.04 + storm * 0.12);
    built.quad.instanceCount = Math.floor(rain * Math.min(1, Math.max(0, rainK)));

    if (key.current && w) key.current.color.setRGB(w.tint[0], w.tint[1], w.tint[2]);
    if (flashLight.current) flashLight.current.intensity = flash * 5;
  });

  return (
    <>
      {sky && (
        <>
          <mesh material={built.sky} renderOrder={-1}>
            <sphereGeometry args={[900, 32, 16]} />
          </mesh>
          <mesh material={built.clouds} position={[0, 320, 0]} rotation-x={-Math.PI / 2} renderOrder={-1}>
            <planeGeometry args={[3600, 3600]} />
          </mesh>
        </>
      )}
      <primitive object={built.rainMesh} />
      <directionalLight ref={key} position={[-40, 80, 30]} intensity={0.6} color="#b8c4ff" />
      <directionalLight ref={flashLight} position={[60, 200, -80]} intensity={0} color="#c8d4ff" />
    </>
  );
}
