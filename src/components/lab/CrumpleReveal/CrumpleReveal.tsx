import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useLoader, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { labShots, profile } from "../demo";
import { createCrumpleMaterial } from "../shared/crumple";
import { GLStage } from "../shared/GLStage";
import { useLabReducedMotion } from "../shared/motion";
import { rng } from "../shared/rng";
import { ballLayout } from "./desk";
import s from "./CrumpleReveal.module.css";

export type Sheet = { src: string; caption: string; size: [number, number] };

const LAB_SHEETS: Sheet[] = [
  { src: profile.photoUrl, caption: profile.name, size: [1.2, 1.01] },
  ...labShots.slice(0, 5).map((shot) => ({ src: shot.src, caption: shot.caption, size: [1.6, 0.9] as [number, number] })),
];

const CAM_Z = 6;
const FOV = 40;
const OPEN_Z = 1.5; // the smoothed sheet floats this far above the desk
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
const PHONE = typeof window !== "undefined" && Math.min(window.screen.width, window.screen.height) < 768;

/** Everything the scene and the overlay share: desk size in world units, ball scale and positions. */
function deskFor(width: number, height: number, count: number) {
  const aspect = width / Math.max(1, height);
  const H = 2 * CAM_Z * TAN;
  const W = H * aspect;
  const b = Math.min(1, Math.max(0.5, W / 6.5));
  const spots = ballLayout(count, 11, { w: W * 0.9 - b, h: H * 0.8 - b }, 1.55 * b);
  const Hz = 2 * (CAM_Z - OPEN_Z) * TAN;
  const Wz = Hz * aspect;
  const fit = (size: [number, number]) => Math.min((0.7 * Wz) / size[0], (0.52 * Hz) / size[1]);
  // While one sheet is open the others roll aside into a row along the front edge, clear of it.
  const bp = 0.7 * b;
  const gap = Math.min(1.35 * bp, (W * 0.9) / Math.max(1, count - 1));
  const spotFor = (i: number, open: number | null) => {
    if (open === null) return { ...spots[i], s: b };
    const k = i < open ? i : i - 1;
    return { x: (k - (count - 2) / 2) * gap, y: -H / 2 + 0.85 * bp, s: bp };
  };
  return { W, H, Wz, Hz, b, spotFor, fit, px: width / W, pxOpen: width / Wz };
}
type Desk = ReturnType<typeof deskFor>;

/** A shared soft shadow for the balls. */
function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, "rgba(0,0,0,0.75)");
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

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

function Scene({ sheets, desk, open, hover, onSettle }: { sheets: Sheet[]; desk: Desk; open: number | null; hover: number | null; onSettle: (i: number, state: "flat" | "ball" | "moving") => void }) {
  const maps = useLoader(THREE.TextureLoader, sheets.map((sh) => sh.src));
  const segs = PHONE ? 32 : 64;
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, segs, segs), [segs]);
  const shadowMap = useMemo(shadowTexture, []);
  const mats = useMemo(
    () =>
      maps.map((m, i) => {
        m.colorSpace = THREE.SRGBColorSpace;
        m.anisotropy = 4;
        return createCrumpleMaterial(m, { size: sheets[i].size, seed: i * 1.37 + 0.3, segments: segs });
      }),
    [maps, segs, sheets],
  );
  const spins = useMemo(() => {
    const r = rng(29);
    return sheets.map(() => [(r() - 0.5) * 2 * Math.PI, (r() - 0.5) * 2 * Math.PI, (r() - 0.5) * 2 * Math.PI] as const);
  }, [sheets]);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const shadows = useRef<(THREE.Mesh | null)[]>([]);
  const dim = useRef<THREE.MeshBasicMaterial>(null);
  const targets = useRef<string[]>([]);
  const lastDesk = useRef<Desk | null>(null);

  useEffect(
    () => () => {
      geo.dispose();
      shadowMap.dispose();
      mats.forEach((m) => m.dispose());
      maps.forEach((m) => m.dispose());
    },
    [geo, shadowMap, mats, maps],
  );

  // Tween each sheet to its target for the open one, hover and desk size. A sheet whose target
  // is unchanged is left alone, so a ball still crumpling back is never cut short.
  useEffect(() => {
    const instant = lastDesk.current !== desk;
    lastDesk.current = desk;
    sheets.forEach((sheet, i) => {
      const g = groups.current[i];
      const sh = shadows.current[i];
      if (!g || !sh) return;
      const u = mats[i].uniforms.uCrumple;
      const shade = sh.material as THREE.MeshBasicMaterial;
      const spot = desk.spotFor(i, open);
      const isOpen = open === i;
      const lift = !isOpen && hover === i ? 0.3 * spot.s : 0;
      const pos = isOpen ? { x: 0, y: 0, z: OPEN_Z } : { x: spot.x, y: spot.y, z: lift };
      const scale = isOpen ? desk.fit(sheet.size) : spot.s;
      const rot = isOpen ? [0, 0, 0] : spins[i];
      const flat = isOpen ? 0 : 1;
      const key = `${pos.x},${pos.y},${pos.z},${scale},${flat}`;
      const prev = targets.current[i];
      if (key === prev && !instant) return;
      targets.current[i] = key;
      const crumpleChanged = prev === undefined || Number(prev.split(",")[4]) !== flat;
      gsap.killTweensOf([g.position, g.scale, g.rotation, shade, sh.position, sh.scale]);
      if (instant) {
        gsap.killTweensOf(u);
        g.position.set(pos.x, pos.y, pos.z);
        g.scale.setScalar(scale);
        g.rotation.set(rot[0], rot[1], rot[2]);
        sh.position.set(spot.x + 0.12 * spot.s, spot.y - 0.16 * spot.s, -0.5 * spot.s);
        sh.scale.setScalar(1.5 * spot.s);
        u.value = flat;
        shade.opacity = isOpen ? 0 : 0.8;
        onSettle(i, isOpen ? "flat" : "ball");
        return;
      }
      const d = crumpleChanged ? (isOpen ? 1.25 : 0.95) : 0.35;
      gsap.to(g.position, { ...pos, duration: d, ease: "power3.inOut" });
      gsap.to(g.scale, { x: scale, y: scale, z: scale, duration: d, ease: "power3.inOut" });
      gsap.to(g.rotation, { x: rot[0], y: rot[1], z: rot[2], duration: d, ease: "power3.inOut" });
      gsap.to(shade, { opacity: isOpen ? 0 : 0.8, duration: d * 0.6 });
      if (!isOpen) {
        gsap.to(sh.position, { x: spot.x + 0.12 * spot.s, y: spot.y - 0.16 * spot.s, z: -0.5 * spot.s, duration: d, ease: "power3.inOut" });
        gsap.to(sh.scale, { x: 1.5 * spot.s, y: 1.5 * spot.s, z: 1.5 * spot.s, duration: d, ease: "power3.inOut" });
      }
      if (crumpleChanged) {
        gsap.killTweensOf(u);
        onSettle(i, "moving");
        gsap.to(u, {
          value: flat,
          duration: d * 1.1,
          ease: isOpen ? "power2.inOut" : "power3.in",
          onComplete: () => onSettle(i, isOpen ? "flat" : "ball"),
        });
      }
    });
    if (dim.current) gsap.to(dim.current, { opacity: open === null ? 0 : 0.35, duration: instant ? 0 : 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, hover, desk, mats]);

  useEffect(
    () => () => {
      groups.current.forEach((g) => g && gsap.killTweensOf([g.position, g.scale, g.rotation]));
      mats.forEach((m) => gsap.killTweensOf(m.uniforms.uCrumple));
    },
    [mats],
  );

  return (
    <>
      <Rig />
      {sheets.map((_, i) => (
        <group key={i}>
          <mesh ref={(m) => (shadows.current[i] = m)} renderOrder={-1}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={shadowMap} transparent depthWrite={false} opacity={0.8} />
          </mesh>
          <group ref={(g) => (groups.current[i] = g)}>
            <mesh geometry={geo} material={mats[i]} frustumCulled={false} />
          </group>
        </group>
      ))}
      <mesh position={[0, 0, OPEN_Z - 0.3]}>
        <planeGeometry args={[desk.W * 1.2, desk.H * 1.2]} />
        <meshBasicMaterial ref={dim} color="#05060a" transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}

/** The flat version: a grid of the pictures; choosing one crossfades it in large. Used for reduced motion and while no canvas is free. */
function Poster({ sheets, open, setOpen }: { sheets: Sheet[]; open: number | null; setOpen: (i: number | null) => void }) {
  // Keep the last picture while it fades out.
  const last = useRef(open);
  if (open !== null) last.current = open;
  const pic = last.current;
  return (
    <div className={s.poster}>
      <ul className={s.grid}>
        {sheets.map((sh, i) => (
          <li key={sh.src}>
            <button type="button" className={s.thumb} aria-pressed={open === i} aria-label={`Open: ${sh.caption}`} onClick={() => setOpen(open === i ? null : i)}>
              <img src={sh.src} alt="" loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
      <div className={`${s.focus} ${open !== null ? s.shown : ""}`} aria-hidden={open === null}>
        {pic !== null && (
          <figure>
            <img src={sheets[pic].src} alt={sheets[pic].caption} decoding="async" />
            <figcaption>{sheets[pic].caption}</figcaption>
          </figure>
        )}
        <button type="button" className={s.close} tabIndex={open === null ? -1 : 0} onClick={() => setOpen(null)}>
          Close
        </button>
      </div>
    </div>
  );
}

/**
 * Paper balls on a desk. Choose one and it smooths out, flat and facing you,
 * into the picture it was (faint creases stay), while the one that was open
 * crumples back into a ball.
 */
export default function CrumpleReveal({ sheets = LAB_SHEETS }: { sheets?: Sheet[] }) {
  return sheets.length ? <CrumpleDesk sheets={sheets} /> : null;
}

function CrumpleDesk({ sheets }: { sheets: Sheet[] }) {
  const reduced = useLabReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 520 });
  const [open, setOpen] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [states, setStates] = useState<("flat" | "ball" | "moving")[]>(() => sheets.map(() => "ball"));
  const desk = useMemo(() => deskFor(size.w, size.h, sheets.length), [size, sheets.length]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize((p) => (Math.abs(p.w - width) > 1 || Math.abs(p.h - height) > 1 ? { w: width, h: height } : p));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const onSettle = (i: number, st: "flat" | "ball" | "moving") =>
    setStates((p) => (p[i] === st ? p : p.map((v, k) => (k === i ? st : v))));

  const toggle = (i: number) => setOpen((o) => (o === i ? null : i));
  const poster = <Poster sheets={sheets} open={open} setOpen={setOpen} />;
  const sheet = open !== null ? sheets[open] : null;
  const sheetPx = sheet ? { w: sheet.size[0] * desk.fit(sheet.size) * desk.pxOpen, h: sheet.size[1] * desk.fit(sheet.size) * desk.pxOpen } : null;

  const overlay = (
    <div className={s.overlay}>
      {sheets.map((sh, i) => {
        const spot = desk.spotFor(i, open);
        const d = spot.s * desk.px * 1.05;
        return (
          <button
            key={sh.src}
            type="button"
            className={s.ball}
            style={{ left: size.w / 2 + spot.x * desk.px - d / 2, top: size.h / 2 - spot.y * desk.px - d / 2, width: d, height: d }}
            aria-pressed={open === i}
            aria-label={`${open === i ? "Crumple" : "Smooth out"}: ${sh.caption}`}
            data-state={states[i]}
            onClick={() => toggle(i)}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover((h) => (h === i ? null : h))}
            onFocus={() => setHover(i)}
            onBlur={() => setHover((h) => (h === i ? null : h))}
          />
        );
      })}
      {sheet && sheetPx && (
        <button
          type="button"
          className={s.sheet}
          style={{ left: size.w / 2 - sheetPx.w / 2, top: size.h / 2 - sheetPx.h / 2, width: sheetPx.w, height: sheetPx.h }}
          aria-label={`Crumple: ${sheet.caption}`}
          tabIndex={-1}
          onClick={() => setOpen(null)}
        />
      )}
    </div>
  );

  return (
    <div className={s.root}>
      <div ref={root} className={s.desk}>
        {reduced ? (
          poster
        ) : (
          <GLStage id="crumple-reveal" poster={poster} dpr={PHONE ? [1, 1.5] : [1, 2]} overlay={overlay}>
            <Scene sheets={sheets} desk={desk} open={open} hover={hover} onSettle={onSettle} />
          </GLStage>
        )}
      </div>
      <p className={s.caption} aria-live="polite">
        {sheet ? (
          <>
            <span className={s.label}>Smoothed out</span>
            {sheet.caption}
          </>
        ) : (
          <>
            <span className={s.label}>{reduced ? "Pictures" : "Paper balls"}</span>
            {reduced ? "Choose one to see it large." : "Choose a ball to smooth it out · Esc crumples it back"}
          </>
        )}
      </p>
    </div>
  );
}
