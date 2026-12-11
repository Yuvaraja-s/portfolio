import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { audio } from "../../../lib/audio";
import { profile } from "../demo";
import { useLabReducedMotion } from "../shared/motion";
import { holesTorn, tornEdgePath } from "./tear";
import s from "./TearTicket.module.css";

const HOLES = 10;
const PITCH = 16; // px between perforation holes
const HEIGHT = HOLES * PITCH;
const PULL = 14; // px of pull per hole
const STUB_W = 112;

const serialText = (n: number) => `No. ${String(n).padStart(6, "0")}`;
const restAngle = (torn: number) => (torn / HOLES) * 4;

/**
 * An admission ticket: pull the stub sideways and it tears off hole by hole.
 * Let go early and it springs back, hanging by what's left; tear the last
 * hole and it flutters away while a fresh ticket is printed.
 */
export default function TearTicket({
  name = profile.name,
  line = `Full Stack · ${profile.subtitle}`,
  links = [],
}: {
  name?: string;
  line?: string;
  links?: { label: string; href: string }[];
}) {
  const reduced = useLabReducedMotion();
  const [torn, setTorn] = useState(0);
  const [serial, setSerial] = useState(1);
  const [status, setStatus] = useState("");
  const ticket = useRef<HTMLDivElement>(null);
  const stub = useRef<HTMLDivElement>(null);
  const holes = useRef<(HTMLSpanElement | null)[]>([]);
  const drag = useRef<{ id: number; x0: number; base: number } | null>(null);
  const tornRef = useRef(0);
  const serialRef = useRef(1);
  const leaving = useRef(false);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => () => void tl.current?.kill(), []);

  // A fresh ticket: slides in (fades in when reduced).
  useLayoutEffect(() => {
    if (serial === 1 || !ticket.current) return;
    const t = reducedRef.current
      ? gsap.fromTo(ticket.current, { opacity: 0 }, { opacity: 1, duration: 0.3 })
      : gsap.fromTo(ticket.current, { x: -36, opacity: 0 }, { x: 0, opacity: 1, duration: 0.55, ease: "power3.out" });
    return () => void t.kill();
  }, [serial]);

  const reprint = () => {
    tl.current?.kill();
    tl.current = null;
    if (stub.current) gsap.set(stub.current, { x: 0, y: 0, rotation: 0, opacity: 1 });
    tornRef.current = 0;
    leaving.current = false;
    setTorn(0);
    serialRef.current += 1;
    setSerial(serialRef.current);
    setStatus(`Ticket ${serialText(serialRef.current)} printed`);
  };

  const flyAway = () => {
    const el = stub.current;
    if (!el || leaving.current) return;
    leaving.current = true;
    drag.current = null;
    setStatus("Stub torn off");
    tl.current = reducedRef.current
      ? gsap.timeline({ onComplete: reprint }).to(el, { opacity: 0, duration: 0.3 })
      : gsap
          .timeline({ onComplete: reprint })
          .to(el, { keyframes: { rotation: [restAngle(HOLES), 14, 6, 22, 34], ease: "sine.inOut" }, duration: 1.15 }, 0)
          .to(el, { x: "+=150", y: 240, duration: 1.15, ease: "power1.in" }, 0)
          .to(el, { opacity: 0, duration: 0.45, ease: "power1.in" }, 0.7);
  };

  // Tear up to `n` holes, ticking (and flashing) each new one.
  const tearTo = (n: number) => {
    if (n <= tornRef.current || leaving.current) return;
    for (let i = tornRef.current; i < n; i++) {
      audio.tick();
      const h = holes.current[i];
      if (h && !reducedRef.current) {
        // The flash runs between the palette's red and the hole's own colour (lab or city tokens).
        const css = getComputedStyle(h);
        const red = css.getPropertyValue("--c-red").trim() || "#e0213f";
        const hole = css.getPropertyValue("--c-obsidian").trim() || "#0b0d10";
        gsap.fromTo(h, { scale: 1.8, backgroundColor: red }, { scale: 1, backgroundColor: hole, duration: 0.35, ease: "power2.out", clearProps: "all" });
      }
    }
    tornRef.current = n;
    setTorn(n);
    setStatus(`${n} of ${HOLES} holes torn`);
    if (n >= HOLES) flyAway();
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (leaving.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gsap.killTweensOf(stub.current);
    // Already-torn holes count as pull already made.
    drag.current = { id: e.pointerId, x0: e.clientX, base: tornRef.current * PULL };
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const pull = d.base + Math.max(0, e.clientX - d.x0);
    tearTo(holesTorn(pull, PULL, HOLES));
    if (!reducedRef.current && !leaving.current && stub.current) {
      const give = Math.min(pull, HOLES * PULL);
      gsap.set(stub.current, { x: give * 0.16, rotation: restAngle(tornRef.current) + (give / (HOLES * PULL)) * 6 });
    }
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (leaving.current || !stub.current) return;
    // Let go early: it springs back and hangs by the holes still holding.
    if (reducedRef.current) gsap.set(stub.current, { x: 0, rotation: 0 });
    else gsap.to(stub.current, { x: 0, rotation: restAngle(tornRef.current), duration: 0.8, ease: "elastic.out(1, 0.42)" });
  };

  const edge = tornEdgePath(torn, HOLES, PITCH, HEIGHT);
  const clip = `path("${edge} L${STUB_W} ${HEIGHT} L${STUB_W} 0 Z")`;

  return (
    <div data-no-web className={s.root}>
      <div ref={ticket} className={s.ticket}>
        <div className={s.body}>
          <span className={s.admit}>Admit one</span>
          <span className={s.name}>{name}</span>
          <span className={s.line}>{line}</span>
          {links.length > 0 && (
            <span className={s.links}>
              {links.map((l) => (
                <a key={l.href} href={l.href} className={s.link} {...(/^https?:/.test(l.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {l.label}
                </a>
              ))}
            </span>
          )}
          <span className={s.serial}>{serialText(serial)}</span>
        </div>
        <div className={s.perf} aria-hidden>
          {Array.from({ length: HOLES }, (_, i) => (
            <span key={i} ref={(el) => (holes.current[i] = el)} className={`${s.hole} ${i < torn ? s.holeTorn : ""}`} />
          ))}
        </div>
        <div
          ref={stub}
          className={s.stub}
          style={{ clipPath: clip, WebkitClipPath: clip, transformOrigin: "0% 100%" }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          aria-hidden
        >
          <span className={s.stubAdmit}>Admit one</span>
          <span className={s.stubSerial}>{serialText(serial)}</span>
          <span className={s.grip}>Pull →</span>
        </div>
      </div>
      <div className={s.controls}>
        <button type="button" className={`${s.tear} hit`} onClick={() => tearTo(tornRef.current + 1)}>
          Tear
        </button>
        <p className={s.status} aria-live="polite">
          {status}
        </p>
      </div>
    </div>
  );
}
