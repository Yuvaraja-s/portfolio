import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MOON_DIR, WATER_Y } from "./seaTheme";
import { band, grade } from "./waterGrade";

/**
 * Moonlight entering the water bends towards the vertical (Snell's law, ~1.33)
 * and keeps travelling away from the moon. Tilted a little less than the
 * physical angle so the shafts read as falling, not lying down.
 */
function shaftAxis() {
  const toward = new THREE.Vector3(-MOON_DIR.x, 0, -MOON_DIR.z).normalize();
  const sinIn = Math.sqrt(1 - MOON_DIR.y * MOON_DIR.y);
  const angle = Math.asin(sinIn / 1.33) * 0.55;
  return toward.multiplyScalar(Math.sin(angle)).setY(-Math.cos(angle)).normalize();
}

const vertex = /* glsl */ `
  attribute vec3 aRoot;
  attribute float aWidth;
  attribute float aSeed;
  uniform float uTime;
  uniform float uLength;
  uniform vec3 uAxis;
  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    // A ribbon hanging from the surface along the light's direction, turned
    // about its own axis to face the camera, swaying a little over time.
    vec3 axis = normalize(uAxis + vec3(sin(uTime * 0.13 + aSeed * 6.3), 0.0, cos(uTime * 0.11 + aSeed * 4.1)) * 0.04);
    float along = position.y * uLength;
    vec3 p = aRoot + axis * along;
    vec3 side = normalize(cross(axis, cameraPosition - p));
    p += side * position.x * aWidth;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);

    vUv = vec2(position.x, position.y);
    float breathe = 0.55 + 0.45 * sin(uTime * (0.25 + aSeed * 0.3) + aSeed * 40.0);
    float d = distance(cameraPosition, p);
    vAlpha = breathe * smoothstep(3.0, 14.0, d) * (1.0 - smoothstep(45.0, 80.0, d));
  }
`;

const fragment = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    float across = 1.0 - abs(vUv.x * 2.0);
    across *= across;
    float along = smoothstep(0.0, 0.06, vUv.y) * pow(1.0 - vUv.y, 1.8);
    float a = across * along * vAlpha * uOpacity * 0.28;
    if (a < 0.002) discard;
    gl_FragColor = vec4(vec3(0.62, 0.74, 0.86), a);
    #include <colorspace_fragment>
  }
`;

/** Shafts of moonlight slanting down through the shallows (about and services). */
export default function LightShafts({ count = 22 }: { count?: number }) {
  const mesh = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    const pos: number[] = [];
    const root: number[] = [];
    const width: number[] = [];
    const seed: number[] = [];
    const index: number[] = [];
    for (let i = 0; i < count; i++) {
      // Roots on the surface ahead of the shallow stops, so the shafts cross their view.
      const r = [(Math.random() - 0.5) * 64, WATER_Y, -8 - Math.random() * 80];
      const w = 1.2 + Math.random() * 3.4;
      const s = Math.random();
      for (const [x, y] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]]) {
        pos.push(x, y, 0);
        root.push(...r);
        width.push(w);
        seed.push(s);
      }
      const b = i * 4;
      index.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aRoot", new THREE.Float32BufferAttribute(root, 3));
    g.setAttribute("aWidth", new THREE.Float32BufferAttribute(width, 1));
    g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
    g.setIndex(index);
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uLength: { value: 70 }, uAxis: { value: shaftAxis() }, uOpacity: { value: 0 } }),
    []
  );

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    // Bright in the break and the shallows, gone by the stack.
    const o = grade.under * (1 - band(grade.norm, 0.25, 0.6));
    m.visible = o > 0.001;
    uniforms.uOpacity.value = o;
    uniforms.uTime.value += delta;
  });

  return (
    <mesh ref={mesh} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
