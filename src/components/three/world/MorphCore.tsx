import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { world } from "../../../lib/world";
import { stations } from "./stations";

/** How far in front of the camera the icon floats: well in front of the giant words. */
const DIST = 6;
/** Icon size on screen, as a fraction of the screen height. */
const SIZE_FRAC = 0.065;
/** Stroke radius of the bright core, and of the soft glow around it. */
const CORE_R = 0.065;
const GLOW_R = 0.24;

/* ------------------------------------------------------------------ */
/* Icons as strokes, drawn in a box about 3.4 wide around the origin.  */
/* ------------------------------------------------------------------ */

type P = [number, number];
type Stroke = { pts: P[]; closed?: boolean; smooth?: boolean };
type Icon = { strokes: Stroke[]; dots?: [number, number, number][] };

const ellipse = (rx: number, ry: number, rot = 0, n = 72): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const [x, y] = [Math.cos(a) * rx, Math.sin(a) * ry];
    return [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)];
  });
const ring = (cx: number, cy: number, r: number): Stroke => ({
  pts: ellipse(r, r, 0, 28).map(([x, y]) => [x + cx, y + cy]),
  closed: true,
  smooth: true,
});
const mirror = (pts: P[]): P[] => pts.map(([x, y]) => [-x, y]);

const leftBrace: P[] = [[-0.5, 1.15], [-0.92, 1.02], [-0.98, 0.38], [-1.32, 0], [-0.98, -0.38], [-0.92, -1.02], [-0.5, -1.15]];
const chevron = (y: number): P[] => [[-1.6, y], [0, y - 0.6], [1.6, y]];

// One icon per station.shape: hero, about/training, services/principles, stack, experience, work.
const ICONS: Icon[] = [
  // </>
  {
    strokes: [
      { pts: [[-0.75, 0.85], [-1.65, 0], [-0.75, -0.85]] },
      { pts: [[0.75, 0.85], [1.65, 0], [0.75, -0.85]] },
      { pts: [[0.4, 1.05], [-0.4, -1.05]] },
    ],
  },
  // React-style atom
  {
    strokes: [0, Math.PI / 3, -Math.PI / 3].map((rot) => ({ pts: ellipse(1.7, 0.6, rot), closed: true, smooth: true })),
    dots: [[0, 0, 0.2]],
  },
  // { … }
  {
    strokes: [
      { pts: leftBrace, smooth: true },
      { pts: mirror(leftBrace), smooth: true },
    ],
    dots: [[-0.34, 0, 0.085], [0, 0, 0.085], [0.34, 0, 0.085]],
  },
  // Layers: a stack of services
  {
    strokes: [
      { pts: [[-1.6, 0.55], [0, 1.15], [1.6, 0.55], [0, -0.05]], closed: true },
      { pts: chevron(0) },
      { pts: chevron(-0.55) },
    ],
  },
  // Terminal window with a prompt
  {
    strokes: [
      { pts: [[-1.8, 1.2], [1.8, 1.2], [1.8, -1.2], [-1.8, -1.2]], closed: true },
      { pts: [[-1.8, 0.72], [1.8, 0.72]] },
      { pts: [[-1.25, 0.3], [-0.7, -0.1], [-1.25, -0.5]] },
      { pts: [[-0.45, -0.55], [0.45, -0.55]] },
    ],
    dots: [[-1.45, 0.97, 0.08], [-1.15, 0.97, 0.08], [-0.85, 0.97, 0.08]],
  },
  // Git graph: main line, a branch that forks and merges back
  {
    strokes: [
      ring(-1.5, -0.5, 0.22),
      ring(0, -0.5, 0.22),
      ring(1.5, -0.5, 0.22),
      ring(0, 0.8, 0.22),
      { pts: [[-1.28, -0.5], [-0.22, -0.5]] },
      { pts: [[0.22, -0.5], [1.28, -0.5]] },
      { pts: [[-1.5, -0.28], [-1.3, 0.45], [-0.75, 0.78], [-0.22, 0.8]], smooth: true },
      { pts: [[0.22, 0.8], [0.75, 0.78], [1.3, 0.45], [1.5, -0.28]], smooth: true },
    ],
  },
];

const v3 = ([x, y]: P) => new THREE.Vector3(x, y, 0);

/** Every stroke of an icon as round-capped tubes of radius r, merged into one geometry. */
function buildIcon(icon: Icon, r: number) {
  const parts: THREE.BufferGeometry[] = [];
  const joint = (p: THREE.Vector3, radius = r) => parts.push(new THREE.SphereGeometry(radius, 10, 8).translate(p.x, p.y, p.z));
  for (const s of icon.strokes) {
    const pts = s.pts.map(v3);
    if (s.smooth) {
      const curve = new THREE.CatmullRomCurve3(pts, !!s.closed, "centripetal");
      parts.push(new THREE.TubeGeometry(curve, s.closed ? 96 : 48, r, 8, !!s.closed));
      if (!s.closed) [pts[0], pts[pts.length - 1]].forEach((p) => joint(p));
    } else {
      const loop = s.closed ? [...pts, pts[0]] : pts;
      for (let i = 0; i < loop.length - 1; i++) parts.push(new THREE.TubeGeometry(new THREE.LineCurve3(loop[i], loop[i + 1]), 1, r, 8, false));
      // Round joints and caps keep corners clean.
      pts.forEach((p) => joint(p));
    }
  }
  icon.dots?.forEach(([x, y, d]) => joint(new THREE.Vector3(x, y, 0), Math.max(d, r) + (r - CORE_R)));
  const merged = mergeGeometries(parts.map((g) => g.toNonIndexed()));
  parts.forEach((g) => g.dispose());
  return merged;
}

/* Soft glow: brightest where the tube faces you, fading to nothing at its edge. */
const glowVertex = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const glowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.5);
    gl_FragColor = vec4(uColor, f * uOpacity);
  }
`;

const CORE = new THREE.Color("#ffffff");
const GLOW = new THREE.Color("#e0213f");
const tmpOffset = new THREE.Vector3();
const tmpTarget = new THREE.Vector3();
const tmpColor = new THREE.Color();
const smooth = (t: number) => {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

/**
 * A small neon line icon in a bottom corner of the screen: a white stroke
 * in a soft gold glow, like a neon sign. It rides with the camera, swaps corners and
 * turns into the next section's icon on the way there.
 */
export default function MorphCore({ compact }: { compact: boolean }) {
  const camera = useThree((s) => s.camera);
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);

  const icons = useMemo(
    () =>
      ICONS.map((icon) => ({
        core: buildIcon(icon, CORE_R),
        glow: buildIcon(icon, GLOW_R),
        coreMat: new THREE.MeshBasicMaterial({ color: CORE.clone(), transparent: true, toneMapped: false, depthWrite: false }),
        glowMat: new THREE.ShaderMaterial({
          vertexShader: glowVertex,
          fragmentShader: glowFragment,
          uniforms: { uColor: { value: GLOW.clone() }, uOpacity: { value: 0 } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      })),
    []
  );

  useEffect(
    () => () =>
      icons.forEach((i) => {
        i.core.dispose();
        i.glow.dispose();
        i.coreMat.dispose();
        i.glowMat.dispose();
      }),
    [icons]
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const g = group.current;
    const holder = inner.current;
    if (!g || !holder) return;

    const s = THREE.MathUtils.clamp(world.station, 0, stations.length - 1);
    const i0 = Math.floor(s);
    const i1 = Math.min(i0 + 1, stations.length - 1);
    const f = s - i0;
    const A = stations[i0];
    const B = stations[i1];

    // Bottom corner of the screen, in front of the giant words. Each section
    // takes the side its station names, so the icon swaps corners as you go.
    const cam = camera as THREE.PerspectiveCamera;
    const halfH = DIST * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const halfW = halfH * cam.aspect;
    const side = THREE.MathUtils.lerp(Math.sign(A.core[0]) || 1, Math.sign(B.core[0]) || 1, f);
    // Higher and further in than the WhatsApp button and scroll bar on the right.
    tmpOffset.set(side * halfW * (compact ? 0.6 : 0.7), -halfH * (compact ? 0.48 : 0.42), -DIST);
    // Locked to the camera (which is already smoothed) so it never lags behind
    // during a fast flight and drifts into the lens.
    tmpTarget.copy(tmpOffset).applyQuaternion(camera.quaternion).add(camera.position);
    g.position.copy(tmpTarget);
    const scale = (halfH * 2 * SIZE_FRAC) / 3.4;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, scale, 6, delta));
    g.quaternion.copy(camera.quaternion);

    const t = state.clock.elapsedTime;
    holder.rotation.y = Math.sin(t * 0.5) * 0.6 + world.pointer.x * 0.3;
    holder.rotation.x = Math.sin(t * 0.33) * 0.2 - world.pointer.y * 0.2;

    // Hand over between the two icons: the old one turns away and fades out,
    // then the new one turns in.
    const same = A.shape === B.shape;
    const wOut = same ? 1 : 1 - smooth(f * 2);
    const wIn = same ? 0 : smooth(f * 2 - 1);

    // Accent from hovered project cards; otherwise white core, gold glow.
    const accentHex = world.accent ?? world.sceneAccent;
    const accent = accentHex ? tmpColor.set(accentHex) : null;
    const k = 1 - Math.exp(-5 * delta);

    holder.children.forEach((child, i) => {
      const w = i === A.shape ? wOut : i === B.shape ? wIn : 0;
      child.visible = w > 0.01;
      if (!child.visible) return;
      const away = 1 - w;
      child.rotation.y = (i === A.shape ? -1 : 1) * away * Math.PI * 0.5;
      child.scale.setScalar(0.7 + 0.3 * w);
      const { coreMat, glowMat } = icons[i];
      // Kept quiet: a hint in the corner, not a second headline.
      coreMat.opacity = w * 0.5;
      glowMat.uniforms.uOpacity.value = w * 0.3;
      (glowMat.uniforms.uColor.value as THREE.Color).lerp(accent ?? GLOW, k);
    });
  });

  return (
    <group ref={group}>
      <group ref={inner}>
        {icons.map((icon, i) => (
          <group key={i} visible={false}>
            <mesh geometry={icon.glow} material={icon.glowMat} renderOrder={1} />
            <mesh geometry={icon.core} material={icon.coreMat} renderOrder={2} />
          </group>
        ))}
      </group>
    </group>
  );
}
