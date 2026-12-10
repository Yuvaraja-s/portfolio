import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { bubbleAmount } from "./deep";

const BOX = new THREE.Vector3(16, 26, 16);
const STREAMS = 10;

const vertex = /* glsl */ `
  attribute vec3 aStream;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPx;
  uniform float uOpacity;
  uniform float uBreak;
  uniform vec3 uBox;
  varying float vAlpha;

  void main() {
    // Bubbles rise in streams around the camera, faster than it climbs, and
    // wobble more as they near the surface and break up.
    float rise = uTime * (5.0 + aSeed * 4.0);
    float wob = 0.12 + uBreak * 1.6;
    vec3 p = aStream + vec3(
      sin(uTime * (2.0 + aSeed * 3.0) + aSeed * 40.0) * wob,
      position.y + rise,
      cos(uTime * (1.7 + aSeed * 2.0) + aSeed * 23.0) * wob
    );
    vec3 rel = mod(p + uBox * 0.5, uBox) - uBox * 0.5;
    vec4 mv = viewMatrix * vec4(cameraPosition + rel, 1.0);
    gl_Position = projectionMatrix * mv;
    float d = -mv.z;
    gl_PointSize = clamp((0.6 + aSeed * 1.6) * (1.0 + uBreak) * uPx * 30.0 / max(d, 0.5), 1.0, 14.0 * uPx);
    float edge = 1.0 - smoothstep(0.38, 0.5, abs(rel.y) / uBox.y);
    vAlpha = uOpacity * edge * smoothstep(0.6, 2.5, d) * (1.0 - uBreak * step(0.5, fract(aSeed * 7.0)));
  }
`;

const fragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    // A thin bright rim with a glint, nearly clear inside.
    float rim = smoothstep(0.5, 0.42, d) * smoothstep(0.28, 0.42, d);
    float glint = smoothstep(0.12, 0.0, length(c - vec2(-0.14, -0.14)));
    float a = (rim * 0.8 + glint + 0.06 * smoothstep(0.5, 0.0, d)) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.82, 0.9, 0.96), a);
    #include <colorspace_fragment>
  }
`;

/** Streams of bubbles rising past the camera on the ascent from the seabed, breaking up at the surface. */
export default function Bubbles({ count = 520 }: { count?: number }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const points = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const streams = Array.from({ length: STREAMS }, (_, i) => {
      const a = (i / STREAMS) * Math.PI * 2 + Math.random() * 0.4;
      const r = 2.5 + Math.random() * 5;
      return [Math.cos(a) * r, 0, Math.sin(a) * r - 2];
    });
    const pos = new Float32Array(count * 3);
    const stream = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([0, Math.random() * BOX.y, 0], i * 3);
      stream.set(streams[i % STREAMS], i * 3);
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aStream", new THREE.BufferAttribute(stream, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPx: { value: dpr },
      uOpacity: { value: 0 },
      uBreak: { value: 0 },
      uBox: { value: BOX },
    }),
    [dpr]
  );

  useFrame((_, delta) => {
    const p = points.current;
    if (!p) return;
    const o = bubbleAmount(world.station) * world.under;
    p.visible = o > 0.001;
    if (!p.visible) return;
    uniforms.uTime.value += delta;
    uniforms.uOpacity.value = o;
    uniforms.uBreak.value = 1 - world.under;
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  );
}
