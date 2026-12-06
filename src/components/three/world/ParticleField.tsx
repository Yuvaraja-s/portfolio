import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../../lib/world";

const PALETTE = ["#e4123a", "#1f6fff", "#4de3ff", "#f4f1e8", "#a35bff", "#2fd38a"];

/** Developer glyphs drawn into a 4x4 atlas; each particle shows one cell. */
const GLYPHS = ["</>", "{ }", "=>", "( )", "[ ]", "&&", "//", ";", "0", "1", "#", "$_", "++", "!=", "λ", "</"];
const GRID = 4;

function makeGlyphAtlas() {
  const cell = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = cell * GRID;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    GLYPHS.forEach((glyph, i) => {
      const x = (i % GRID) * cell + cell / 2;
      const y = Math.floor(i / GRID) * cell + cell / 2;
      const size = glyph.length >= 3 ? 46 : glyph.length === 2 ? 58 : 72;
      ctx.font = `700 ${size}px "JetBrains Mono", ui-monospace, Consolas, monospace`;
      ctx.shadowColor = "rgba(255,255,255,0.9)";
      ctx.shadowBlur = 10;
      ctx.fillText(glyph, x, y + 2);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

const vertex = /* glsl */ `
  attribute float aSeed;
  attribute float aGlyph;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uSize;
  uniform float uWarp;
  uniform vec2 uPointer;
  uniform float uAspect;
  uniform vec3 uShock; // xy: NDC origin, z: age in seconds
  uniform float uDim;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlyph;

  // Push a projected point away from a screen position, in NDC.
  vec2 away(vec2 ndc, vec2 from, out float dist) {
    vec2 v = ndc - from;
    v.x *= uAspect;
    dist = length(v);
    vec2 dir = dist > 1e-4 ? v / dist : vec2(0.0);
    dir.x /= uAspect;
    return dir;
  }

  void main() {
    vec3 p = position;
    p.y += sin(uTime * 0.18 + aSeed * 6.2831) * 0.8;
    p.x += cos(uTime * 0.12 + aSeed * 12.0) * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    // Glyphs part around the cursor, and a click sends a ring through them.
    vec2 ndc = gl_Position.xy / gl_Position.w;
    float dp;
    vec2 dirP = away(ndc, uPointer, dp);
    ndc += dirP * smoothstep(0.32, 0.0, dp) * 0.09;
    float ring = 0.0;
    if (uShock.z < 2.2) {
      float ds;
      vec2 dirS = away(ndc, uShock.xy, ds);
      float radius = uShock.z * 1.5;
      ring = exp(-pow((ds - radius) * 7.0, 2.0)) * (1.0 - uShock.z / 2.2);
      ndc += dirS * ring * 0.14;
    }
    gl_Position.xy = ndc * gl_Position.w;

    float pulse = 0.75 + 0.25 * sin(uTime * (0.8 + aSeed * 1.5) + aSeed * 40.0);
    // Glyphs swell as the camera zooms between sections.
    gl_PointSize = min(uSize * (0.6 + aSeed * 0.8) * (1.0 + uWarp * 0.9) * (40.0 / -mv.z), 72.0);
    vColor = aColor;
    vAlpha = (pulse * uDim + ring * 1.2) * smoothstep(95.0, 12.0, -mv.z) * smoothstep(0.8, 4.0, -mv.z);
    vGlyph = aGlyph;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlyph;
  void main() {
    float g = floor(vGlyph + 0.5);
    vec2 cell = vec2(mod(g, ${GRID}.0), floor(g / ${GRID}.0));
    vec2 uv = (cell + vec2(gl_PointCoord.x, gl_PointCoord.y)) / ${GRID}.0;
    uv.y = 1.0 - uv.y;
    float a = texture2D(uAtlas, uv).a;
    if (a < 0.02) discard;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

/**
 * Background field of drifting code glyphs: brackets, arrows, operators and
 * bits, tinted in the brand palette and fading with distance.
 */
export default function ParticleField({ count, size = 15 }: { count: number; size?: number }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const material = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const glyphs = new Float32Array(count);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 46;
      positions[i * 3 + 2] = 12 - Math.random() * 222;
      c.set(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      colors.set([c.r, c.g, c.b], i * 3);
      seeds[i] = Math.random();
      glyphs[i] = Math.floor(Math.random() * GLYPHS.length);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    g.setAttribute("aGlyph", new THREE.BufferAttribute(glyphs, 1));
    return g;
  }, [count]);

  const atlas = useMemo(makeGlyphAtlas, []);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: size * dpr },
      uWarp: { value: 0 },
      uAtlas: { value: atlas },
      uPointer: { value: new THREE.Vector2(9, 9) },
      uAspect: { value: 1 },
      uShock: { value: new THREE.Vector3(0, 0, 99) },
      uDim: { value: 0.5 },
    }),
    [dpr, atlas, size]
  );

  useFrame((_, delta) => {
    if (!material.current) return;
    material.current.uniforms.uTime.value += delta;
    const u = material.current.uniforms;
    u.uWarp.value = world.warp;
    // Quiet by default, quieter still behind text you are reading.
    u.uDim.value = 0.5 * (1 - 0.55 * world.reading);
    u.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight);
    // Follow the cursor softly; park it off-screen during the tour.
    const px = world.touring ? 9 : world.pointer.x;
    const py = world.touring ? 9 : world.pointer.y;
    u.uPointer.value.x += (px - u.uPointer.value.x) * 0.15;
    u.uPointer.value.y += (py - u.uPointer.value.y) * 0.15;
    u.uShock.value.set(world.shock.x, world.shock.y, (performance.now() - world.shock.at) / 1000);
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
