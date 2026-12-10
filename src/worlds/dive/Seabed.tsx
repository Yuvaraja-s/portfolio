import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { floorHeight } from "./deep";
import { projectLights } from "./ProjectLights";
import { NOISE_GLSL, OUTPUT_GLSL } from "./seaTheme";
import { grade } from "./waterGrade";

const SIZE = 170;
const CENTER_Z = -150;
const LIGHTS = projectLights.length;

const vertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uWater;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform vec3 uLightPos[${LIGHTS}];
  uniform vec3 uLightCol[${LIGHTS}];
  uniform float uLightPow[${LIGHTS}];
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${NOISE_GLSL}

  // Thin moving filaments, like caustics but from living light below, not the sun above.
  float filaments(vec2 p, float t) {
    float a = vnoise(p + vec2(t * 0.11, -t * 0.07));
    float b = vnoise(p * 1.7 - vec2(t * 0.06, t * 0.09) + 5.3);
    return pow(1.0 - abs(a - b), 10.0);
  }

  void main() {
    vec3 n = normalize(vNormal);
    float grain = fbm(vWorld.xz * 0.35);
    vec3 col = vec3(0.016, 0.019, 0.024) * (0.7 + 0.6 * grain);

    // Bioluminescent light drifting over the rock, pooling in patches.
    float patchy = smoothstep(0.35, 0.75, fbm(vWorld.xz * 0.04 + uTime * 0.01));
    float f = filaments(vWorld.xz * 0.28, uTime) * 0.7 + filaments(vWorld.xz * 0.61 + 9.0, uTime * 1.3) * 0.35;
    col += vec3(0.16, 0.46, 0.5) * f * patchy * (0.35 + 0.65 * max(n.y, 0.0)) * 0.55;

    // The project lights pool on the floor around them.
    for (int i = 0; i < ${LIGHTS}; i++) {
      vec3 l = uLightPos[i] - vWorld;
      float d2 = dot(l, l);
      float lambert = max(dot(n, normalize(l)), 0.0) * 0.7 + 0.3;
      col += uLightCol[i] * uLightPow[i] * lambert * 0.55 / (1.0 + d2 * 0.12);
    }

    float d = distance(cameraPosition, vWorld);
    col = mix(col, uWater, smoothstep(uFogNear, uFogFar, d));
    ${OUTPUT_GLSL}
  }
`;

/** The rock floor at the bottom of the dive, lit only by living light and the project lights. */
export default function Seabed({ compact = false }: { compact?: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const seg = compact ? 96 : 192;

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, CENTER_Z);
    const pos = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, floorHeight(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, [seg]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWater: { value: new THREE.Color() },
      uFogNear: { value: 4 },
      uFogFar: { value: 40 },
      uLightPos: { value: projectLights.map((l) => l.pos) },
      uLightCol: { value: projectLights.map(() => new THREE.Color()) }, // display values, like the rest of the shader
      uLightPow: { value: projectLights.map(() => 0) },
    }),
    []
  );

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    m.visible = grade.under > 0.5 && grade.norm > 0.78;
    if (!m.visible) return;
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uWater.value.copy(grade.display);
    uniforms.uFogFar.value = 56 - 22 * grade.norm;
    projectLights.forEach((l, i) => {
      uniforms.uLightCol.value[i].copy(l.color).convertLinearToSRGB();
      uniforms.uLightPow.value[i] = l.power;
    });
  });

  return (
    <mesh ref={mesh} geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
    </mesh>
  );
}
