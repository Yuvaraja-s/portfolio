import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import gsap from "gsap";
import { labShots } from "../demo";
import { useLabReducedMotion } from "../shared/motion";
import { projectedRest, snapTo } from "../shared/inertia";
import { activeIndex } from "./ring";
import s from "./CircularSlider.module.css";

type Item = { src: string; caption: string };

const FRICTION = 3; // 1/s: a throw travels velocity/3 degrees before it stops
const MAX_SPIN = 1440; // deg/s: the fastest throw counted
const RADIUS = 1.55; // ring radius in card widths: leaves gaps the far side shows through

/**
 * Cards on a true 3D ring. Drag (or flick) to spin it: it coasts to a stop
 * on a whole card. The far side shows through the gaps, mirrored and dimmed,
 * so the ring reads as a cylinder. Arrow keys step one card.
 */
export default function CircularSlider({ items = labShots.slice(0, 8), label = "Screenshots of this site" }: { items?: Item[]; label?: string }) {
  const reduced = useLabReducedMotion();
  const n = items.length;
  const step = 360 / n;
  const [active, setActive] = useState(0);
  const scene = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const goal = useRef(0);
  const activeRef = useRef(0);
  const tween = useRef<gsap.core.Tween | null>(null);
  const drag = useRef<{ id: number; x: number; moved: number; perPx: number; samples: { t: number; a: number }[] } | null>(null);

  /** Turn the ring to a (degrees) and shade each card by how far it faces away. */
  const apply = useCallback(
    (a: number) => {
      angle.current = a;
      const el = ring.current;
      if (!el) return;
      el.style.setProperty("--a", `${a}deg`);
      el.querySelectorAll<HTMLElement>("[data-card]").forEach((c, i) => {
        const cos = Math.cos(((i * step + a) * Math.PI) / 180);
        c.style.setProperty("--shade", (cos >= 0 ? (1 - cos) * 0.45 : 0.45 + -cos * 0.3).toFixed(3));
      });
      const i = activeIndex(a, n);
      if (i !== activeRef.current) {
        activeRef.current = i;
        setActive(i);
      }
    },
    [n, step],
  );

  useLayoutEffect(() => apply(angle.current), [apply]);
  useEffect(() => () => void tween.current?.kill(), []);

  /** Spin to target degrees; duration matches the release speed so the hand-off doesn't jolt. */
  const spinTo = (target: number, velocity = 0) => {
    tween.current?.kill();
    goal.current = target;
    if (reduced) {
      apply(target);
      return;
    }
    const dist = Math.abs(target - angle.current);
    const duration = velocity ? gsap.utils.clamp(0.45, 2.2, (3 * dist) / Math.abs(velocity)) : 0.6;
    const st = { a: angle.current };
    tween.current = gsap.to(st, { a: target, duration, ease: "power3.out", onUpdate: () => apply(st.a) });
  };

  const stepBy = (d: number) => spinTo(snapTo(goal.current, step) - d * step);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") stepBy(1);
    else if (e.key === "ArrowLeft") stepBy(-1);
    else return;
    e.preventDefault();
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current) return;
    tween.current?.kill();
    const card = ring.current?.querySelector<HTMLElement>("[data-card]");
    const r = (card?.offsetWidth ?? 200) * RADIUS;
    drag.current = { id: e.pointerId, x: e.clientX, moved: 0, perPx: 180 / (Math.PI * r), samples: [{ t: e.timeStamp, a: angle.current }] };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    d.x = e.clientX;
    d.moved += Math.abs(dx);
    apply(angle.current + dx * d.perPx);
    d.samples.push({ t: e.timeStamp, a: angle.current });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > 90) d.samples.shift();
  };

  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (e.type === "pointerup" && d.moved < 5) {
      // A tap on a side card brings it round the short way.
      // The scene holds the capture, so find the card under the pointer.
      const card = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-card]");
      const i = card ? Number(card.dataset.card) : activeRef.current;
      const delta = ((((i - activeRef.current) % n) + n + n / 2) % n) - n / 2;
      spinTo(snapTo(angle.current, step) - delta * step);
      return;
    }
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const dt = (last.t - first.t) / 1000;
    const v = dt > 0 && e.timeStamp - last.t < 80 ? gsap.utils.clamp(-MAX_SPIN, MAX_SPIN, (last.a - first.a) / dt) : 0;
    spinTo(snapTo(reduced ? angle.current : projectedRest(angle.current, v, FRICTION), step), reduced ? 0 : v);
  };

  const caption = items[active]?.caption ?? "";

  return (
    <div data-no-web className={s.root}>
      <div
        ref={scene}
        className={s.scene}
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        data-active={active}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div ref={ring} className={s.ring} style={{ ["--n" as string]: n }} aria-hidden="true">
          {items.map((it, i) => {
            const [, date, note] = it.caption.split(" · ");
            return (
              <figure key={`${i}:${it.src}`} className={`${s.card} ${i === active ? s.on : ""}`} data-card={i} style={{ ["--i" as string]: i }}>
                <img src={it.src} alt="" loading="lazy" decoding="async" draggable={false} />
                <figcaption>
                  <span>{date ?? ""}</span>
                  {note ?? it.caption}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
      <div className={s.foot}>
        <button type="button" className={`${s.arrow} hit`} aria-label="Previous card" onClick={() => stepBy(-1)}>
          ‹
        </button>
        <p className={s.caption} aria-live="polite">
          <span className={s.count}>
            {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
          {caption}
        </p>
        <button type="button" className={`${s.arrow} hit`} aria-label="Next card" onClick={() => stepBy(1)}>
          ›
        </button>
      </div>
    </div>
  );
}
