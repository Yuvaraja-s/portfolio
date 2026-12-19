import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { coverUV } from "./cover";
import type { Film } from "./films";
import type { Transition } from "./timeline";
import { swapImage } from "./swapImage";

/**
 * The studio's shared look, as GLSL. Films are colour-graded when they are
 * encoded (art/tools/frames.py), so the plane only lifts blacks and adds the
 * grain and vignette; 3D materials call studioGrade so they sit in the same footage.
 */
export const gradeChunk = /* glsl */ `
const vec3 OBSIDIAN = vec3(0.0431, 0.0431, 0.0471); // midnight black #0B0B0C
float studioHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 studioLift(vec3 c) { return OBSIDIAN + clamp(c, 0.0, 1.0) * (1.0 - OBSIDIAN); }
// saturation 0.84, contrast 1.04, blacks lifted to obsidian
vec3 studioGrade(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 0.84);
  c = (c - 0.5) * 1.04 + 0.5;
  return studioLift(c);
}
// vignette 0.25, film grain 0.035 (seed changes every frame)
vec3 studioFinish(vec3 c, vec2 st, vec2 px, float seed) {
  float r = length(st - 0.5) * 1.41421;
  c *= 1.0 - 0.25 * smoothstep(0.35, 1.0, r);
  c += (studioHash(floor(px) + seed * vec2(17.31, 31.73)) - 0.5) * 2.0 * 0.035;
  return clamp(c, 0.0, 1.0);
}
`;

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
uniform sampler2D uTex;
uniform float uHas;
uniform vec2 uScale;
uniform vec2 uOffset;
uniform vec2 uRes;
uniform float uSeed;
uniform float uTransition;
uniform float uKind;
varying vec2 vUv;
${gradeChunk}
const vec3 LIME = vec3(0.831, 0.992, 0.380); // #D4FD61
const float W = 0.06;                        // wipe edge, as WIPE_EDGE in transition.ts
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = studioHash(i), b = studioHash(i + vec2(1.0, 0.0)), c = studioHash(i + vec2(0.0, 1.0)), d = studioHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
void main() {
  vec2 st = vec2(vUv.x, 1.0 - vUv.y);          // top-left origin, as in cover.ts
  vec3 c = OBSIDIAN;
  if (uHas > 0.5) c = studioLift(texture2D(uTex, st * uScale + uOffset).rgb); // ImageBitmap rows run top-down
  // Transitions (formulas mirrored in transition.ts): grains fade the film up under the scattering portrait;
  // wipe sweeps it in behind a noisy ink front with a lime edge; seam and none cut straight.
  float m = 1.0, edge = 0.0;
  if (uKind > 0.5 && uKind < 1.5) m = smoothstep(0.0, 1.0, uTransition);
  else if (uKind > 1.5 && uKind < 2.5) {
    float n = vnoise(st * vec2(9.0, 5.0)) * 0.6 + vnoise(st * vec2(31.0, 17.0)) * 0.4;
    float e = 0.75 * (st.x * 0.8 + (1.0 - st.y) * 0.2) + 0.25 * n;
    float p = uTransition * (1.0 + 2.0 * W) - W;
    m = smoothstep(e - W, e + W, p);
    edge = 1.0 - abs(2.0 * m - 1.0);
  }
  c = mix(OBSIDIAN, c, m);
  c = mix(c, LIME, edge * edge * 0.85);
  gl_FragColor = vec4(studioFinish(c, st, st * uRes, uSeed), 1.0);
}
`;

const KIND: Record<Transition, number> = { none: 0, grains: 1, wipe: 2, seam: 3 };

/** What the plane shows; written by the scroll handler, read every frame (no React re-render per scroll). */
export type PlaneState = { film: Film | null; frame: number; transition: number; kind: Transition; shown: number };

/** The decoded frame nearest to the one wanted, with its index, or null. */
export type FrameSource = (film: Film, i: number) => { bitmap: ImageBitmap; index: number } | null;

/** Full-screen, cover-cropped frame of the current film, drawn behind everything in the same pass. */
export default function FilmPlane({ state, source }: { state: PlaneState; source: FrameSource }) {
  const size = useThree((s) => s.size);
  const tex = useMemo(() => {
    const t = new THREE.Texture();
    t.flipY = false;
    t.colorSpace = THREE.NoColorSpace; // frames are display-ready sRGB; the shader passes them through
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uTex: { value: tex },
          uHas: { value: 0 },
          uScale: { value: new THREE.Vector2(1, 1) },
          uOffset: { value: new THREE.Vector2(0, 0) },
          uRes: { value: new THREE.Vector2(1, 1) },
          uSeed: { value: 0 },
          uTransition: { value: 1 },
          uKind: { value: 0 },
        },
      }),
    [tex],
  );
  useEffect(
    () => () => {
      material.dispose();
      tex.dispose();
    },
    [material, tex],
  );

  useFrame(({ gl }) => {
    const u = material.uniforms;
    const { film } = state;
    const got = film ? source(film, state.frame) : null;
    if (got && tex.image !== got.bitmap) swapImage(tex, got.bitmap);
    state.shown = got ? got.index : -1;
    u.uHas.value = got ? 1 : 0;
    if (film) {
      const c = coverUV(size.width, size.height, film.aspect);
      u.uScale.value.set(c.scale[0], c.scale[1]);
      u.uOffset.value.set(c.offset[0], c.offset[1]);
    }
    const dpr = gl.getPixelRatio();
    u.uRes.value.set(size.width * dpr, size.height * dpr);
    u.uSeed.value = Math.floor(performance.now() / (1000 / 24)) % 997; // grain moves at 24 fps
    u.uTransition.value = state.transition;
    u.uKind.value = KIND[state.kind];
  });

  return (
    <mesh frustumCulled={false} renderOrder={-1000} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
