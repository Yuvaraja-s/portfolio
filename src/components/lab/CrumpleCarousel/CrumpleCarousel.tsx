import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import * as THREE from "three";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { labShots } from "../demo";
import { createCrumpleMaterial } from "../shared/crumple";
import { GLStage } from "../shared/GLStage";
import { decay, projectedRest, snapTo } from "../shared/inertia";
import { useLabReducedMotion } from "../shared/motion";
import { crumpleForOffset } from "./carousel";
import s from "./CrumpleCarousel.module.css";

type Item = { src: string; caption: string };

const CAM_Z = 6;
const FOV = 40;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
const FRICTION = 3;
const NEAR = 1.7; // centre-to-neighbour spacing, in poster scales
const FAR = 1.25; // spacing further out, where the posters are balls
const PHONE = typeof window !== "undefined" && Math.min(window.screen.width, window.screen.height) < 768;

/** Row geometry for a stage of width × height px. */
function rowFor(width: number, height: number) {
  const H = 2 * CAM_Z * TAN;
  const W = (H * width) / Math.max(1, height);
  const S = Math.min(((width < 600 ? 0.6 : 0.45) * W) / 1.6, (0.6 * H) / 0.9);
  return { W, H, S, px: width / W, pxPerItem: (NEAR * S * width) / W };
}
type Row = ReturnType<typeof rowFor>;

/** x of a poster at offset items from the centre: wide gaps next to the flat one, tighter among the balls. */
const xFor = (o: number, S: number) => Math.sign(o) * (Math.min(Math.abs(o), 1) * NEAR + Math.max(Math.abs(o) - 1, 0) * FAR) * S;

type Motion = { pos: number; v: number; target: number; dragging: boolean };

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

function Scene({ items, row, motion, onIndex }: { items: Item[]; row: Row; motion: React.MutableRefObject<Motion>; onIndex: (i: number) => void }) {
  const maps = useLoader(THREE.TextureLoader, items.map((it) => it.src));
  const segs = PHONE ? 32 : 64;
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, segs, segs), [segs]);
  const mats = useMemo(
    () =>
      maps.map((m, i) => {
        m.colorSpace = THREE.SRGBColorSpace;
        m.anisotropy = 4;
        return createCrumpleMaterial(m, { seed: i * 2.13 + 0.7, segments: segs });
      }),
    [maps, segs],
  );
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const last = useRef(-1);

  useEffect(
    () => () => {
      geo.dispose();
      mats.forEach((m) => m.dispose());
      maps.forEach((m) => m.dispose());
    },
    [geo, mats, maps],
  );

  useFrame((_, delta) => {
    const m = motion.current;
    const dt = Math.min(0.05, delta);
    if (!m.dragging && m.pos !== m.target) {
      // Coast: velocity decays as v·e^(−F·t), integrated exactly; go() aimed it to stop on the target.
      m.pos += (m.v / FRICTION) * (1 - Math.exp(-FRICTION * dt));
      m.v = decay(m.v, FRICTION, dt);
      if (Math.abs(m.target - m.pos) < 2e-3) {
        m.pos = m.target;
        m.v = 0;
      }
    }
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const o = i - m.pos;
      const x = xFor(o, row.S);
      mesh.visible = Math.abs(x) < row.W / 2 + row.S * 1.2;
      if (!mesh.visible) return;
      const c = crumpleForOffset(o);
      mats[i].uniforms.uCrumple.value = c;
      mesh.position.set(x, 0, -0.5 * c * row.S);
      mesh.scale.setScalar(row.S * (1 - 0.3 * c));
      // Balls roll as they travel (c² keeps the crinkled neighbours upright); flat at the centre.
      const roll = c * c;
      mesh.rotation.set(0.6 * roll, (((i * 0.37) % 1) - 0.5) * roll, (o * 1.1 + ((i * 0.61) % 1) - 0.5) * roll);
    });
    const idx = Math.round(m.pos);
    if (idx !== last.current) {
      last.current = idx;
      onIndex(idx);
    }
  });

  return (
    <>
      <Rig />
      {items.map((_, i) => (
        <mesh key={i} ref={(me) => (meshes.current[i] = me)} geometry={geo} material={mats[i]} frustumCulled={false} />
      ))}
    </>
  );
}

/** The flat version: a horizontal scroller that snaps to each poster. */
function Scroller({ items, label }: { items: Item[]; label: string }) {
  return (
    <ul className={s.scroller} aria-label={label}>
      {items.map((it) => (
        <li key={it.src}>
          <figure>
            <img src={it.src} alt="" loading="lazy" decoding="async" />
            <figcaption>{it.caption}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

/**
 * A row of posters where only the centred one lies flat: its neighbours
 * crinkle and the outer ones are balled up, smoothing out as they reach the
 * middle. Drag, flick or scroll sideways; it coasts and settles on a poster.
 */
export default function CrumpleCarousel({ items = labShots, label = "Screenshots of this site" }: { items?: Item[]; label?: string }) {
  const reduced = useLabReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 900, h: 480 });
  const [index, setIndex] = useState(0);
  const row = useMemo(() => rowFor(size.w, size.h), [size]);
  const motion = useRef<Motion>({ pos: 0, v: 0, target: 0, dragging: false });
  const drag = useRef<{ id: number; x: number; moved: number; samples: { t: number; p: number }[] } | null>(null);
  const wheelIdle = useRef(0);
  const n = items.length;
  const clampI = (p: number) => Math.min(n - 1, Math.max(0, p));
  /** Head for poster i: the velocity is set so an exponential coast stops exactly on it. */
  const go = (i: number) => {
    const m = motion.current;
    m.target = clampI(i);
    m.v = (m.target - m.pos) * FRICTION;
    m.dragging = false;
  };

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

  // Sideways wheel (trackpads, shift-scroll) moves the row; vertical wheel is left to the page.
  useEffect(() => {
    const el = surface;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!dx) return;
      e.preventDefault();
      const m = motion.current;
      m.dragging = true;
      m.pos = clampI(m.pos + dx / row.pxPerItem);
      window.clearTimeout(wheelIdle.current);
      wheelIdle.current = window.setTimeout(() => go(snapTo(m.pos, 1)), 120);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheelIdle.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface, row, n]);

  const onKey = (e: KeyboardEvent) => {
    const t = motion.current.target;
    if (e.key === "ArrowRight") go(t + 1);
    else if (e.key === "ArrowLeft") go(t - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else return;
    e.preventDefault();
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current) return;
    const m = motion.current;
    m.dragging = true;
    drag.current = { id: e.pointerId, x: e.clientX, moved: 0, samples: [{ t: e.timeStamp, p: m.pos }] };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    d.x = e.clientX;
    d.moved += Math.abs(dx);
    const m = motion.current;
    // Past either end the row gives a little, then resists.
    const next = m.pos - dx / row.pxPerItem;
    m.pos = next < 0 || next > n - 1 ? m.pos - (dx / row.pxPerItem) * 0.3 : next;
    d.samples.push({ t: e.timeStamp, p: m.pos });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > 90) d.samples.shift();
  };

  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const m = motion.current;
    if (e.type === "pointerup" && d.moved < 5) {
      // A tap on a side poster brings it to the centre.
      const r = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / row.px;
      let best = m.target;
      let bestD = Infinity;
      for (let i = 0; i < n; i++) {
        const dd = Math.abs(xFor(i - m.pos, row.S) - x);
        if (dd < bestD) {
          bestD = dd;
          best = i;
        }
      }
      go(best);
      return;
    }
    const a = d.samples[0];
    const b = d.samples[d.samples.length - 1];
    const dt = (b.t - a.t) / 1000;
    const v = dt > 0 && e.timeStamp - b.t < 80 ? (b.p - a.p) / dt : 0;
    go(snapTo(projectedRest(m.pos, Math.max(-12, Math.min(12, v)), FRICTION), 1));
  };

  const scroller = <Scroller items={items} label={label} />;
  const overlay = (
    <div
      ref={setSurface}
      className={s.surface}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      data-index={index}
      onKeyDown={onKey}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    />
  );

  return (
    <div data-no-web className={s.root}>
      <div ref={box} className={s.stage}>
        {reduced ? (
          scroller
        ) : (
          <GLStage id="crumple-carousel" poster={scroller} dpr={PHONE ? [1, 1.5] : [1, 2]} overlay={overlay}>
            <Scene items={items} row={row} motion={motion} onIndex={setIndex} />
          </GLStage>
        )}
      </div>
      {!reduced && (
        <p className={s.caption} aria-live="polite">
          <span className={s.count}>
            {String(index + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
          {items[index]?.caption}
        </p>
      )}
    </div>
  );
}
