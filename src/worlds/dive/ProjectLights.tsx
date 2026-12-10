import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { projects } from "../../data/resume";
import { world } from "../../lib/world";
import { floorHeight, lightLayout } from "./deep";
import { grade } from "./waterGrade";

const DIM = new THREE.Color("#d9dee6");
const tmp = new THREE.Color();

/**
 * One light per project, lying on the seabed. The Seabed reads these to pool
 * their light on the rock, so ProjectLights writes them every frame.
 */
export const projectLights = lightLayout(projects.length).map(([x, z], i) => ({
  key: projects[i].key,
  accent: new THREE.Color(projects[i].accent),
  pos: new THREE.Vector3(x, floorHeight(x, z) + 0.5, z),
  color: DIM.clone(),
  power: 0.25,
}));

const vertex = /* glsl */ `
  attribute vec3 aColor;
  attribute float aPower;
  uniform float uPx;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vPower;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp((10.0 + aPower * 26.0) * uPx * (16.0 / -mv.z), 2.0, 90.0 * uPx);
    vColor = aColor;
    vPower = aPower * uOpacity;
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vPower;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.12, 0.0, d);
    float halo = pow(smoothstep(0.5, 0.0, d), 2.2);
    float a = (core * 1.2 + halo * 0.7) * vPower;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.6), a);
    #include <colorspace_fragment>
  }
`;

/** A soft glow in the water around each light, sized in world units: the picked one colours the water. */
const haloVertex = /* glsl */ `
  attribute vec3 aColor;
  attribute float aPower;
  uniform float uScale;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vPower;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position + vec3(0.0, 1.2, 0.0), 1.0);
    gl_Position = projectionMatrix * mv;
    float radius = 2.0 + aPower * aPower * 7.0;
    gl_PointSize = min(radius * uScale / -mv.z, 420.0);
    vColor = aColor;
    vPower = aPower * aPower * uOpacity;
  }
`;

const haloFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vPower;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(max(1.0 - d, 0.0), 2.4) * 0.32 * vPower;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vColor, a);
    #include <colorspace_fragment>
  }
`;

/**
 * Projects as lights on the seabed: all dim platinum; the picked project's
 * light burns in its accent colour, and a hovered row's light pulses.
 */
export default function ProjectLights() {
  const dpr = useThree((s) => s.viewport.dpr);
  const points = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(projectLights.flatMap((l) => l.pos.toArray()), 3));
    g.setAttribute("aColor", new THREE.Float32BufferAttribute(new Float32Array(projectLights.length * 3), 3));
    g.setAttribute("aPower", new THREE.Float32BufferAttribute(new Float32Array(projectLights.length), 1));
    return g;
  }, []);

  const uniforms = useMemo(() => ({ uPx: { value: dpr }, uOpacity: { value: 0 } }), [dpr]);
  const haloUniforms = useMemo(() => ({ uScale: { value: 1 }, uOpacity: { value: 0 } }), []);
  const halo = useRef<THREE.Points>(null);

  useFrame(({ clock, camera, size }, delta) => {
    const p = points.current;
    if (!p || !halo.current) return;
    const o = grade.under * THREE.MathUtils.smoothstep(grade.norm, 0.8, 0.88);
    p.visible = halo.current.visible = o > 0.001;
    uniforms.uOpacity.value = o;
    haloUniforms.uOpacity.value = o;
    // Pixels per world unit at distance 1, so the halo keeps its size in the water.
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 55;
    haloUniforms.uScale.value = (size.height * dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
    const k = Math.min(1, delta * 4);
    const col = geometry.getAttribute("aColor") as THREE.BufferAttribute;
    const pow = geometry.getAttribute("aPower") as THREE.BufferAttribute;
    projectLights.forEach((l, i) => {
      const picked = world.project === l.key;
      const hovered = world.hoverProject === l.key;
      const pulse = hovered ? 0.35 + 0.35 * Math.sin(clock.elapsedTime * 6) : 0;
      l.power += ((picked ? 1 : 0.25) + pulse - l.power) * k;
      l.color.lerp(tmp.copy(picked || hovered ? l.accent : DIM), k);
      col.setXYZ(i, l.color.r, l.color.g, l.color.b);
      pow.setX(i, l.power);
    });
    col.needsUpdate = true;
    pow.needsUpdate = true;
  });

  return (
    <>
    <points ref={halo} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={haloVertex}
        fragmentShader={haloFragment}
        uniforms={haloUniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
    </>
  );
}
