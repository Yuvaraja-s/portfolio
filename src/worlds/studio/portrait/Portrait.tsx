import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { portraitRect } from "../../../lib/portraitRect";
import { parseGrains } from "./grains";

const POUR_MS = 1600;

const vertex = /* glsl */ `
attribute float aTone;
attribute float aSeed;
uniform vec4 uRect;      // left, top, width, height (CSS px, page top)
uniform vec2 uView;      // view size, CSS px
uniform float uScroll;   // page scroll, CSS px
uniform float uPour;     // 0..1 over the pour
uniform float uScatter;  // 0 home .. 1 lifted away (Home -> About)
uniform vec3 uPointer;   // grain space x, y; z = strength
uniform float uDpr;
varying float vTone;
varying float vAlpha;
varying float vGlow;
float ez(float t) { return t * t * (3.0 - 2.0 * t); }
void main() {
  vec3 p = position;
  // pour (pourAt in grains.ts)
  float l = clamp((uPour - aSeed * 0.5) / 0.5, 0.0, 1.0);
  p.y += -(1.0 - ez(l)) * 2.5;
  // the pointer parts the grains: radius 0.36 = 0.18 of the frame height
  vec2 d = p.xy - uPointer.xy;
  float near = smoothstep(0.36, 0.0, length(d)) * uPointer.z;
  p.xy += normalize(d + 1e-5) * near * near * 0.05;
  // lift and scatter (grainAt in grains.ts)
  float e = ez(clamp(uScatter, 0.0, 1.0));
  p += vec3((fract(aSeed * 7.13) - 0.5) * 1.6, 1.2 + fract(aSeed * 13.71) * 1.4, (fract(aSeed * 29.97) - 0.5) * 0.6) * e;
  float hh = uRect.w * 0.5;
  float px = uRect.x + uRect.z * 0.5 + p.x * hh;
  float py = uRect.y + hh - p.y * hh - uScroll;
  gl_Position = vec4(px / uView.x * 2.0 - 1.0, 1.0 - py / uView.y * 2.0, 0.0, 1.0);
  gl_PointSize = uDpr * (1.35 + p.z * 3.0);
  vTone = aTone;
  vAlpha = (1.0 - e * e) * step(0.001, l);
  vGlow = near;
}
`;

const fragment = /* glsl */ `
varying float vTone;
varying float vAlpha;
varying float vGlow;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;
  vec3 col = mix(vec3(0.09, 0.094, 0.106), vec3(0.957, 0.945, 0.933), pow(vTone, 1.1));
  col = mix(col, vec3(0.831, 0.992, 0.380), vGlow * 0.3); // lime where the pointer parts them
  gl_FragColor = vec4(col, 0.92 * vAlpha);
}
`;

export type PortraitState = { chapter: number; transition: number };

/** Home: the owner in grains, standing in front of the name (the name's cut-out is in the page, Hero). */
export default function Portrait({ state }: { state: PortraitState }) {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);
  const t0 = useRef(0);
  const pointer = useRef({ x: 0, y: 0, on: 0, target: 0 });

  useEffect(() => {
    let live = true;
    let made: THREE.BufferGeometry | null = null;
    fetch(`${import.meta.env.BASE_URL}studio/portrait.bin`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((buf) => {
        if (!live) return;
        const g = parseGrains(buf);
        const seed = new Float32Array(g.count);
        for (let i = 0; i < g.count; i++) {
          const v = Math.sin(i * 12.9898) * 43758.5453;
          seed[i] = v - Math.floor(v);
        }
        made = new THREE.BufferGeometry();
        made.setAttribute("position", new THREE.BufferAttribute(g.pos, 3));
        made.setAttribute("aTone", new THREE.BufferAttribute(g.tone, 1));
        made.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
        setGeo(made);
        t0.current = performance.now();
        invalidate();
      })
      .catch(() => undefined); // no portrait: the name stands alone
    return () => {
      live = false;
      made?.dispose();
    };
  }, [invalidate]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uRect: { value: new THREE.Vector4() },
          uView: { value: new THREE.Vector2(1, 1) },
          uScroll: { value: 0 },
          uPour: { value: 0 },
          uScatter: { value: 0 },
          uPointer: { value: new THREE.Vector3() },
          uDpr: { value: 1 },
        },
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  // The pointer, in grain space (frame height = 2, y up), eased in and out.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = portraitRect(window.innerWidth, window.innerHeight);
      const half = r.height / 2;
      pointer.current.x = (e.clientX - (r.left + r.width / 2)) / half;
      pointer.current.y = (r.top + half - window.scrollY - e.clientY) / half;
      pointer.current.target = 1;
      invalidate();
    };
    const leave = () => {
      pointer.current.target = 0;
      invalidate();
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, [invalidate]);

  useFrame(({ gl }, dt) => {
    const u = material.uniforms;
    const r = portraitRect(size.width, size.height);
    u.uRect.value.set(r.left, r.top, r.width, r.height);
    u.uView.value.set(size.width, size.height);
    u.uScroll.value = window.scrollY;
    u.uDpr.value = gl.getPixelRatio();
    const pour = t0.current ? Math.min(1, (performance.now() - t0.current) / POUR_MS) : 0;
    u.uPour.value = pour;
    if (pour < 1) invalidate();
    const pt = pointer.current;
    pt.on += (pt.target - pt.on) * Math.min(1, dt * 6);
    if (Math.abs(pt.target - pt.on) > 0.01) invalidate();
    u.uPointer.value.set(pt.x, pt.y, pt.on);
    u.uScatter.value = state.chapter === 0 ? 0 : state.chapter === 1 ? state.transition : 1;
  });

  if (!geo) return null;
  return <points geometry={geo} material={material} frustumCulled={false} renderOrder={10} />;
}
