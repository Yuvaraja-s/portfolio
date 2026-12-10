import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SECTION_IDS } from "../../lib/world";
import { NOISE_GLSL } from "./seaTheme";
import { stations } from "./stations";
import { band, grade } from "./waterGrade";

/** One band per stack layer, spaced around the stack stop: the camera sinks through the top three. */
const OFFSETS = [9, 6, 3, -3, -6, -9];
const HALF = 80;

const vertex = /* glsl */ `
  attribute float aLevel;
  attribute float aShade;
  varying vec3 vWorld;
  varying float vShade;
  void main() {
    // Infinite sheet: follows the camera sideways, stays put in height.
    vWorld = vec3(cameraPosition.x + position.x, aLevel, cameraPosition.z + position.z);
    vShade = aShade;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uOpacity;
  uniform float uTime;
  varying vec3 vWorld;
  varying float vShade;
  ${NOISE_GLSL}
  void main() {
    vec3 toCam = cameraPosition - vWorld;
    float d = length(toCam);
    float graze = 1.0 - abs(toCam.y) / d; // 1 when seen edge-on: a thin layer reads densest there
    float wisp = smoothstep(0.3, 0.78, fbm(vWorld.xz * 0.045 + vec2(uTime * 0.012, vShade * 7.0)));
    float a = uOpacity * (0.05 + 0.24 * wisp) * (0.6 + 1.6 * pow(graze, 6.0))
      * smoothstep(1.0, 6.0, d) * (1.0 - smoothstep(25.0, 75.0, d));
    if (a < 0.003) discard;
    gl_FragColor = vec4(mix(vec3(0.11, 0.19, 0.26), vec3(0.2, 0.3, 0.38), vShade), a);
    #include <colorspace_fragment>
  }
`;

/** Thermoclines: bands of different water the camera sinks through at the stack chapter. */
export default function Thermoclines() {
  const mesh = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    const stackY = stations[SECTION_IDS.indexOf("stack")].pos[1];
    const pos: number[] = [];
    const level: number[] = [];
    const shade: number[] = [];
    const index: number[] = [];
    OFFSETS.forEach((o, i) => {
      for (const [x, z] of [[-HALF, -HALF], [HALF, -HALF], [-HALF, HALF], [HALF, HALF]]) {
        pos.push(x, 0, z);
        level.push(stackY + o);
        shade.push(i / (OFFSETS.length - 1));
      }
      const b = i * 4;
      index.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aLevel", new THREE.Float32BufferAttribute(level, 1));
    g.setAttribute("aShade", new THREE.Float32BufferAttribute(shade, 1));
    g.setIndex(index);
    return g;
  }, []);

  const uniforms = useMemo(() => ({ uOpacity: { value: 0 }, uTime: { value: 0 } }), []);

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    // Fade in on the way down from the shallows, full at the stack, gone by the twilight.
    const n = grade.norm;
    const o = grade.under * band(n, 0.5, 0.6) * (1 - band(n, 0.7, 0.78));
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
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
