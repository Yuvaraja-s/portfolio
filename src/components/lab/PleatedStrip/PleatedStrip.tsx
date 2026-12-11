import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { GLStage } from "../shared/GLStage";
import { decay, projectedRest, snapTo } from "../shared/inertia";
import { useLabReducedMotion } from "../shared/motion";
import { POSTER_COUNT, drawPoster, posterFontsReady, posterSpec } from "../shared/posters";
import { pleatAngle } from "./pleat";
import s from "./PleatedStrip.module.css";

const CAM_Z = 5;
const FOV = 40;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
const ASPECT = 0.8; // poster width / height
const SEG = 14; // a poster's subdivisions along the drum
const PANELS = 4; // each pleat: two V folds
const SHOWN = 6; // posters built around the front one
const THETA_MAX = 2; // past this (radians round the drum) the strip is not drawn
const YAW = -0.3; // the drum turned a little, so the pleats' zigzag shows along its edge
const COLS = 3;
const ROWS = Math.ceil(POSTER_COUNT / COLS);
const PHONE = typeof window !== "undefined" && Math.min(window.screen.width, window.screen.height) < 768;
const CELL = PHONE ? { w: 360, h: 450 } : { w: 480, h: 600 };
const FRICTION = 3; // a flick coasts with v·e^(−3t)
const CHASE = 14; // the strip follows the wheel this fast
const GLIDE = 5; // and glides to the nearest poster this fast
const HOLD = 320; // ms a touch must rest on the strip before a vertical swipe turns it
const PAPER = "#e2e6ec";
const BG = "#0e1116";

const mod = (i: number, n: number) => ((i % n) + n) % n;

/** Drum geometry for a stage of width × height px. */
function drumFor(width: number, height: number) {
  const H = 2 * CAM_Z * TAN;
  const W = (H * width) / Math.max(1, height);
  const P = Math.min(0.58 * H, (0.78 * W) / ASPECT);
  const R = 1.2 * P;
  const px = height / H;
  return { P, R, Wp: P * ASPECT, g: 0.075 * P, px, pitchPx: P * px, halfPx: R * Math.sin(P / (2 * R)) * px };
}
type Drum = ReturnType<typeof drumFor>;

type Motion = { pos: number; target: number; rate: number; held: boolean; last: number; angle: number };

function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = COLS * CELL.w;
  c.height = ROWS * CELL.h;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  for (let k = 0; k < POSTER_COUNT; k++) {
    ctx.save();
    ctx.translate((k % COLS) * CELL.w, Math.floor(k / COLS) * CELL.h);
    ctx.beginPath();
    ctx.rect(0, 0, CELL.w, CELL.h);
    ctx.clip();
    drawPoster(ctx, posterSpec(k), CELL.w, CELL.h);
    ctx.restore();
  }
  return c;
}

const QUADS = SHOWN * (SEG + PANELS);

function makeStrip() {
  const geo = new THREE.BufferGeometry();
  const nv = QUADS * 4;
  const attr = (size: number) => new THREE.BufferAttribute(new Float32Array(nv * size), size).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", attr(3));
  geo.setAttribute("normal", attr(3));
  geo.setAttribute("uv", attr(2));
  geo.setAttribute("aPaper", attr(1));
  geo.setAttribute("aTheta", attr(1));
  const idx = new Uint16Array(QUADS * 6);
  for (let q = 0; q < QUADS; q++) {
    const b = q * 4;
    idx.set([b, b + 2, b + 1, b + 1, b + 2, b + 3], q * 6);
  }
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return geo;
}

/**
 * Lay the strip round the drum. Along the strip, arc length s runs downwards
 * from the front; b is how far a point sits outside (+) or inside (−) the
 * drum's surface. Posters lie on the surface; each pleat is four panels that
 * zigzag inwards, folded flat (no length) when closed and opening to
 * 4·g·sin(angle) of strip when thrown open.
 */
function writeStrip(geo: THREE.BufferGeometry, d: Drum, pos: number, angle: number) {
  const { P, R, g } = d;
  const hw = d.Wp / 2;
  const sa = Math.sin(angle);
  const ca = Math.cos(angle);
  const pitch = P + PANELS * g * sa;
  const position = geo.attributes.position.array as Float32Array;
  const normal = geo.attributes.normal.array as Float32Array;
  const uv = geo.attributes.uv.array as Float32Array;
  const paper = geo.attributes.aPaper.array as Float32Array;
  const theta = geo.attributes.aTheta.array as Float32Array;
  const insetU = 1.5 / (CELL.w * COLS);
  let q = 0;

  /** One band of the strip from (sA, bA) down to (sB, bB). n = normal (y, z) at each end. */
  const band = (sA: number, bA: number, sB: number, bB: number, nA: [number, number], nB: [number, number], u0: number, u1: number, vA: number, vB: number, pA: number, pB: number) => {
    const tA = sA / R;
    const tB = sB / R;
    const far = (Math.abs(tA) > THETA_MAX && Math.abs(tB) > THETA_MAX) || (sA === sB && bA === bB);
    const rA = R + bA;
    const rB = R + bB;
    for (let k = 0; k < 4; k++) {
      const v = q * 4 + k;
      const lower = k >= 2;
      const right = k % 2 === 1;
      const t = lower ? tB : tA;
      const r = lower ? rB : rA;
      position[v * 3] = far ? 0 : right ? hw : -hw;
      position[v * 3 + 1] = far ? 0 : -r * Math.sin(t);
      position[v * 3 + 2] = far ? -2 * R : r * Math.cos(t) - R;
      const n = lower ? nB : nA;
      normal[v * 3] = 0;
      normal[v * 3 + 1] = n[0];
      normal[v * 3 + 2] = n[1];
      uv[v * 2] = right ? u1 : u0;
      uv[v * 2 + 1] = lower ? vB : vA;
      paper[v] = lower ? pB : pA;
      theta[v] = t;
    }
    q++;
  };
  const radial = (t: number): [number, number] => [-Math.sin(t), Math.cos(t)];

  const first = Math.floor(pos) - 2;
  for (let i = first; i < first + SHOWN; i++) {
    const top = (i - pos) * pitch - P / 2;
    const k = mod(i, POSTER_COUNT);
    const col = k % COLS;
    const row = Math.floor(k / COLS);
    const u0 = (col + insetU * COLS) / COLS;
    const u1 = (col + 1 - insetU * COLS) / COLS;
    const insetV = 1.5 / CELL.h;
    const vAt = (f: number) => 1 - (row + insetV + f * (1 - 2 * insetV)) / ROWS;
    for (let j = 0; j < SEG; j++) {
      const sA = top + (j / SEG) * P;
      const sB = top + ((j + 1) / SEG) * P;
      band(sA, 0, sB, 0, radial(sA / R), radial(sB / R), u0, u1, vAt(j / SEG), vAt((j + 1) / SEG), 0, 0);
    }
    // The pleat below this poster: in, out, in, out.
    const s0 = top + P;
    for (let j = 0; j < PANELS; j++) {
      const sA = s0 + j * g * sa;
      const sB = s0 + (j + 1) * g * sa;
      const bA = j % 2 === 0 ? 0 : -g * ca;
      const bB = j % 2 === 0 ? -g * ca : 0;
      // The panel's face normal: its direction (along, out) turned a quarter, then curved onto the drum.
      const len = Math.hypot(sB - sA, bB - bA) || 1;
      const along = -(bB - bA) / len;
      const out = (sB - sA) / len;
      const tm = (sA + sB) / (2 * R);
      const n: [number, number] = [along * -Math.cos(tm) + out * -Math.sin(tm), along * -Math.sin(tm) + out * Math.cos(tm)];
      if (sa < 0.004) {
        // Folded shut: the panels would only flicker along the seam, so leave them out.
        band(sA, 0, sA, 0, n, n, 0, 0, 0, 0, 1, 1);
        continue;
      }
      band(sA, bA, sB, bB, n, n, 0, 0, 0, 0, 1 - bA / g, 1 - bB / g);
    }
  }
  for (const name of ["position", "normal", "uv", "aPaper", "aTheta"]) geo.attributes[name].needsUpdate = true;
}

const vertex = /* glsl */ `
attribute float aPaper;
attribute float aTheta;
varying vec2 vUv;
varying float vPaper;
varying float vTheta;
varying vec3 vN;
varying vec3 vView;
void main() {
  vUv = uv;
  vPaper = aPaper;
  vTheta = aTheta;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = -mv.xyz;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}`;

const fragment = /* glsl */ `
uniform sampler2D map;
uniform vec3 uPaper;
uniform vec3 uBg;
uniform float uOpen;
varying vec2 vUv;
varying float vPaper;
varying float vTheta;
varying vec3 vN;
varying vec3 vView;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 L = normalize(vec3(-0.35, 0.65, 0.7));
  float diff = max(dot(n, L), 0.0);
  vec3 V = normalize(vView);
  float spec = pow(max(dot(n, normalize(L + V)), 0.0), 32.0) * 0.03;
  bool pleat = vPaper > 0.5;
  vec3 base = (pleat || !gl_FrontFacing) ? uPaper : texture2D(map, vUv).rgb;
  // A pleat barely open is a dark crease; it lightens as the fold opens to the light.
  float shade = pleat ? (0.3 + 0.8 * diff) * (1.0 - 0.5 * clamp(vPaper - 1.0, 0.0, 1.0)) * (0.3 + 0.7 * smoothstep(0.0, 0.5, uOpen)) : 0.62 + 0.45 * diff;
  if (!gl_FrontFacing) shade *= 0.35;
  vec3 col = base * shade + spec;
  col = mix(col, uBg, smoothstep(0.85, 1.85, abs(vTheta)));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function Rig() {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = FOV;
    camera.position.set(0, 0, CAM_Z);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function Scene({ atlas, drum, motion, onIndex, surface }: { atlas: HTMLCanvasElement; drum: Drum; motion: React.MutableRefObject<Motion>; onIndex: (k: number) => void; surface: HTMLDivElement | null }) {
  const geo = useMemo(makeStrip, []);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(atlas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [atlas]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        side: THREE.DoubleSide,
        uniforms: { map: { value: tex }, uPaper: { value: new THREE.Color(PAPER) }, uBg: { value: new THREE.Color(BG) }, uOpen: { value: 0 } },
      }),
    [tex],
  );
  const last = useRef(-1);
  const shownFold = useRef(-1);

  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(
    () => () => {
      mat.dispose();
      tex.dispose();
    },
    [mat, tex],
  );

  useFrame((_, delta) => {
    const m = motion.current;
    const dt = Math.min(0.05, delta);
    if (!m.held && m.pos !== m.target) {
      // Exponential approach: the remaining distance decays as e^(−rate·t).
      m.pos = m.target - decay(m.target - m.pos, m.rate, dt);
      if (Math.abs(m.target - m.pos) < 5e-4) m.pos = m.target;
    }
    const speed = (Math.abs(m.pos - m.last) / Math.max(delta, 1 / 240)) * drum.pitchPx;
    m.last = m.pos;
    // The folds open fast and close lazily.
    const a = pleatAngle(speed);
    m.angle += (a - m.angle) * (1 - Math.exp(-(a > m.angle ? 14 : 3.5) * dt));
    if (a < 0.01 && m.angle < 0.01) m.angle = 0;
    writeStrip(geo, drum, m.pos, m.angle);
    mat.uniforms.uOpen.value = Math.sin(m.angle);
    const idx = mod(Math.round(m.pos), POSTER_COUNT);
    if (idx !== last.current) {
      last.current = idx;
      onIndex(idx);
    }
    if (surface && (Math.abs(m.angle - shownFold.current) > 0.04 || (m.angle === 0 && shownFold.current !== 0))) {
      shownFold.current = m.angle;
      surface.dataset.fold = m.angle.toFixed(2);
    }
  });

  return (
    <>
      <Rig />
      <group rotation={[0, YAW, 0]}>
        <mesh geometry={geo} material={mat} frustumCulled={false} />
      </group>
    </>
  );
}

/** One poster on a 2D canvas, for the flat column. */
function PosterCanvas({ k, ready }: { k: number; ready: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const spec = posterSpec(k);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !ready) return;
    drawPoster(ctx, posterSpec(k), c.width, c.height);
  }, [ready, k]);
  return <canvas ref={ref} width={320} height={400} role="img" aria-label={`${spec.title}: ${spec.kicker}`} />;
}

/** The flat version: the posters in a row that scrolls sideways and snaps; vertical scrolling stays with the page. */
function Column({ ready }: { ready: boolean }) {
  return (
    <ul className={s.column} aria-label="Posters set in code">
      {Array.from({ length: POSTER_COUNT }, (_, k) => (
        <li key={k}>
          <PosterCanvas k={k} ready={ready} />
        </li>
      ))}
    </ul>
  );
}

/**
 * An endless column of posters set in code, joined by paper pleats and
 * wrapped round a drum. Spinning it fast throws the folds open; at rest they
 * close and the nearest poster glides to the centre.
 */
export default function PleatedStrip() {
  const reduced = useLabReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 900, h: 600 });
  const [index, setIndex] = useState(0);
  const [fonts, setFonts] = useState(false);
  const drum = useMemo(() => drumFor(size.w, size.h), [size]);
  const motion = useRef<Motion>({ pos: 0, target: 0, rate: GLIDE, held: false, last: 0, angle: 0 });
  const drag = useRef<{ id: number; y: number; moved: number; samples: { t: number; p: number }[] } | null>(null);
  const moved = useRef(0);
  const armed = useRef(false);
  const wheelIdle = useRef(0);

  useEffect(() => {
    let live = true;
    posterFontsReady().then(() => live && setFonts(true));
    return () => {
      live = false;
    };
  }, []);
  const atlas = useMemo(() => (fonts && !reduced ? makeAtlas() : null), [fonts, reduced]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize((p) => (Math.abs(p.w - width) > 1 || Math.abs(p.h - height) > 1 ? { w: width, h: height } : p));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Settle on the poster nearest `p` (fractional posters), gliding there. */
  const settle = (p: number, rate = GLIDE) => {
    const m = motion.current;
    m.held = false;
    m.target = snapTo(p, 1);
    m.rate = rate;
  };
  /** Is the pointer over the strip itself (not the empty stage beside it)? */
  const overStrip = (el: HTMLElement, x: number) => {
    const r = el.getBoundingClientRect();
    return Math.abs(x - (r.left + r.width / 2)) < (drum.Wp / 2) * drum.px * 1.1;
  };

  // The wheel turns the strip only while the pointer has been moved onto it,
  // so a page scroll passing under a resting pointer carries on scrolling the page.
  useEffect(() => {
    const el = surface;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      const take = armed.current && dy !== 0 && overStrip(el, e.clientX);
      // The page's smooth scroller ignores preventDefault; it skips events whose path carries this.
      if (take) el.setAttribute("data-lenis-prevent-wheel", "");
      else el.removeAttribute("data-lenis-prevent-wheel");
      if (!take) return;
      e.preventDefault();
      const m = motion.current;
      m.held = false;
      m.target += dy / drum.pitchPx;
      m.rate = CHASE;
      window.clearTimeout(wheelIdle.current);
      wheelIdle.current = window.setTimeout(() => settle(motion.current.target), 140);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheelIdle.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface, drum]);

  // Touch: a swipe scrolls the page; a long press on the strip itself (a red
  // frame shows it has been picked up), then a swipe, turns the strip instead.
  useEffect(() => {
    const el = surface;
    if (!el) return;
    el.style.setProperty("--strip-w", `${drum.Wp * drum.px}px`);
    el.style.setProperty("--strip-h", `${drum.halfPx * 2}px`);
    let t: { id: number; y: number; t0: number; over: boolean; own: boolean | null; samples: { t: number; p: number }[] } | null = null;
    let cue = 0;
    const unheld = () => {
      window.clearTimeout(cue);
      el.removeAttribute("data-held");
    };
    const start = (e: TouchEvent) => {
      unheld();
      if (e.touches.length !== 1) {
        if (t?.own) settle(motion.current.pos);
        t = null;
        return;
      }
      const tt = e.touches[0];
      const over = overStrip(el, tt.clientX);
      t = { id: tt.identifier, y: tt.clientY, t0: e.timeStamp, over, own: null, samples: [] };
      moved.current = 0;
      if (over) cue = window.setTimeout(() => el.setAttribute("data-held", ""), HOLD);
    };
    const move = (e: TouchEvent) => {
      const st = t;
      if (!st) return;
      const tt = Array.from(e.changedTouches).find((c) => c.identifier === st.id);
      if (!tt) return;
      const m = motion.current;
      if (st.own === null) {
        st.own = e.cancelable && st.over && e.timeStamp - st.t0 >= HOLD;
        if (!st.own) unheld();
        if (st.own) {
          m.held = true;
          st.samples = [{ t: e.timeStamp, p: m.pos }];
        }
      }
      if (!st.own) return;
      e.preventDefault();
      const dy = tt.clientY - st.y;
      st.y = tt.clientY;
      moved.current += Math.abs(dy);
      m.pos -= dy / drum.pitchPx;
      m.target = m.pos;
      st.samples.push({ t: e.timeStamp, p: m.pos });
      while (st.samples.length > 2 && e.timeStamp - st.samples[0].t > 90) st.samples.shift();
    };
    const end = (e: TouchEvent) => {
      const st = t;
      if (!st || !Array.from(e.changedTouches).some((c) => c.identifier === st.id)) return;
      t = null;
      unheld();
      if (st.own) fling(st.samples, e.timeStamp);
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end, { passive: true });
    el.addEventListener("touchcancel", end, { passive: true });
    return () => {
      unheld();
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface, drum]);

  /** Let go: coast on the release speed and stop on a whole poster. */
  const fling = (samples: { t: number; p: number }[], now: number) => {
    const m = motion.current;
    const a = samples[0];
    const b = samples[samples.length - 1];
    const dt = a && b ? (b.t - a.t) / 1000 : 0;
    const v = dt > 0 && now - b.t < 80 ? (b.p - a.p) / dt : 0;
    settle(projectedRest(m.pos, Math.max(-25, Math.min(25, v)), FRICTION), FRICTION);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || e.button !== 0 || drag.current) return;
    const m = motion.current;
    m.held = true;
    m.target = m.pos;
    moved.current = 0;
    drag.current = { id: e.pointerId, y: e.clientY, moved: 0, samples: [{ t: e.timeStamp, p: m.pos }] };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") armed.current = (armed.current || e.movementX !== 0 || e.movementY !== 0) && overStrip(e.currentTarget, e.clientX);
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y;
    d.y = e.clientY;
    moved.current += Math.abs(dy);
    const m = motion.current;
    m.pos -= dy / drum.pitchPx;
    m.target = m.pos;
    d.samples.push({ t: e.timeStamp, p: m.pos });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > 90) d.samples.shift();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (moved.current < 5) settle(motion.current.target);
    else fling(d.samples, e.timeStamp);
  };
  // A click above or below the front poster brings that neighbour round.
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (moved.current >= 5) return;
    const r = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - (r.top + r.height / 2);
    if (Math.abs(y) <= drum.halfPx) return;
    settle(Math.round(motion.current.target) + Math.sign(y));
  };
  const onKey = (e: KeyboardEvent) => {
    const t = Math.round(motion.current.target);
    if (e.key === "ArrowDown" || e.key === "PageDown") settle(t + 1);
    else if (e.key === "ArrowUp" || e.key === "PageUp") settle(t - 1);
    else return;
    e.preventDefault();
  };

  const column = <Column ready={fonts} />;
  const spec = posterSpec(index);
  const overlay = (
    <div
      ref={setSurface}
      className={s.surface}
      role="group"
      aria-roledescription="carousel"
      aria-label="Posters set in code, on a pleated strip"
      tabIndex={0}
      data-index={index}
      onKeyDown={onKey}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => (armed.current = false)}
      onClick={onClick}
    />
  );

  return (
    <div data-no-web className={s.root}>
      <div ref={box} className={s.stage}>
        {reduced ? (
          column
        ) : (
          <GLStage id="pleated-strip" poster={column} dpr={PHONE ? [1, 1.5] : [1, 2]} overlay={overlay}>
            {atlas && <Scene atlas={atlas} drum={drum} motion={motion} onIndex={setIndex} surface={surface} />}
          </GLStage>
        )}
      </div>
      {!reduced && (
        <p className={s.caption} aria-live="polite">
          <span className={s.count}>
            {String(index + 1).padStart(2, "0")} / {String(POSTER_COUNT).padStart(2, "0")}
          </span>
          {spec.title} · {spec.kicker}
        </p>
      )}
    </div>
  );
}
