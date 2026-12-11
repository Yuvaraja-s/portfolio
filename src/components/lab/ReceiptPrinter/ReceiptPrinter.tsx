import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { Service } from "../../../data/resume";
import { services } from "../demo";
import { useLabReducedMotion } from "../shared/motion";
import { buildReceipt, skyFor, type ReceiptLine } from "./receipt";
import s from "./ReceiptPrinter.module.css";

const TEAR_AT = 60; // px of downward drag that tears the receipt off
const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

type Print = { id: number; service: number; lines: ReceiptLine[] };

/** A zigzag across the top of a w-wide strip, as a clip-path polygon: the torn edge of a falling receipt. */
const tornTop = (teeth = 22) =>
  `polygon(${Array.from({ length: teeth + 1 }, (_, i) => `${(i / teeth) * 100}% ${i % 2 ? 7 : 0}px`).join(", ")}, 100% 100%, 0% 100%)`;

/**
 * A receipt printer. Pick a service and the last receipt winds back into the
 * slot, the new one feeds out line by line, an ink stamp lands on the total and
 * the sky behind moves through the day. Pull the receipt down to tear it off
 * (on touch screens, from the grip at its foot, so the page still scrolls).
 */
type Props = {
  items?: Service[];
  /** What a receipt prints for an item: title, time stamp, rows, then the total line. A service quote by default. */
  lines?: (item: Service, at: Date) => ReceiptLine[];
  /** The ink stamp on the total. */
  stamp?: (item: Service) => string;
  /** The name of the item picker. */
  label?: string;
};

export default function ReceiptPrinter({ items = services, lines = buildReceipt, stamp = () => "Quote", label = "Service" }: Props) {
  return items.length ? <Printer items={items} lines={lines} stampFor={stamp} label={label} /> : null;
}

function Printer({ items, lines, stampFor, label }: { items: Service[]; lines: NonNullable<Props["lines"]>; stampFor: NonNullable<Props["stamp"]>; label: string }) {
  const reduced = useLabReducedMotion();
  const group = useId();
  const [selected, setSelected] = useState(0);
  const [print, setPrint] = useState<Print>(() => ({ id: 0, service: 0, lines: lines(items[0], new Date()) }));
  const stage = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLSpanElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const drag = useRef<{ id: number; y0: number } | null>(null);
  const busy = useRef(false);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => () => void tl.current?.kill(), []);

  // Reduced motion switched on mid-feed: finish the print at once.
  useEffect(() => {
    if (reduced && tl.current?.isActive()) tl.current.progress(1);
  }, [reduced]);

  const printNew = (service: number) => setPrint((p) => ({ id: p.id + 1, service, lines: lines(items[service], new Date()) }));

  // The sky follows the chosen service through the day.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const sky = skyFor(selected, items.length);
    const vars = { "--sky-top": sky.top, "--sky-bottom": sky.bottom };
    if (reduced) {
      gsap.set(el, vars);
      return;
    }
    const t = gsap.to(el, { ...vars, duration: 0.9, ease: "sine.inOut" });
    return () => void t.kill();
  }, [selected, reduced, items.length]);

  // Feed the receipt out line by line, then stamp the total.
  useLayoutEffect(() => {
    const el = paper.current;
    if (!el) return;
    tl.current?.kill();
    gsap.set(el, { y: 0, rotation: 0, opacity: 1, clipPath: "inset(0px 0px 0px 0px)" });
    if (reducedRef.current) {
      gsap.set(stamp.current, { opacity: 0.88, scale: 1, rotation: -9 });
      busy.current = false;
      return;
    }
    busy.current = true;
    const h = el.offsetHeight;
    const rows = [...el.querySelectorAll<HTMLElement>("[data-row]")];
    const t = gsap.timeline({ onComplete: () => void (busy.current = false) });
    t.set(el, { clipPath: `inset(0px 0px ${h}px 0px)` });
    t.set(stamp.current, { opacity: 0, scale: 1.7, rotation: -24 });
    for (const row of rows) {
      const bottom = row.offsetTop + row.offsetHeight + 6;
      t.to(el, { clipPath: `inset(0px 0px ${Math.max(0, h - bottom)}px 0px)`, duration: 0.11, ease: "steps(3)" });
      t.to(el, { y: "+=1.5", duration: 0.04, yoyo: true, repeat: 1 }, "<");
      t.to({}, { duration: 0.06 });
    }
    t.to(el, { clipPath: "inset(0px 0px 0px 0px)", duration: 0.12 });
    t.to(stamp.current, { opacity: 0.88, scale: 1, rotation: -9, duration: 0.32, ease: "back.out(2.4)" }, "+=0.1");
    tl.current = t;
  }, [print.id]);

  const choose = (i: number) => {
    if (i === selected) return;
    setSelected(i);
    const el = paper.current;
    if (reducedRef.current || !el) {
      printNew(i);
      return;
    }
    // Wind the current receipt back up into the slot, then print the new one.
    busy.current = true;
    tl.current?.kill();
    tl.current = gsap.timeline({ onComplete: () => printNew(i) }).to(el, { clipPath: `inset(0px 0px ${el.offsetHeight}px 0px)`, y: -6, duration: 0.38, ease: "power2.in" });
  };

  const tearOff = () => {
    const el = paper.current;
    if (!el || busy.current) return;
    busy.current = true;
    drag.current = null;
    tl.current?.kill();
    tl.current = reducedRef.current
      ? gsap.timeline({ onComplete: () => printNew(selected) }).to(el, { opacity: 0, duration: 0.25 })
      : gsap
          .timeline({ onComplete: () => printNew(selected) })
          .set(el, { clipPath: tornTop() })
          .to(el, { y: "+=420", rotation: 11, duration: 0.85, ease: "power2.in" })
          .to(el, { opacity: 0, duration: 0.35 }, "-=0.35");
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (busy.current || e.button !== 0) return;
    // A finger on the paper scrolls the page; the tear gesture starts on the grip.
    if (e.pointerType !== "mouse" && !(e.target as HTMLElement).closest("[data-grip]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, y0: e.clientY };
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = Math.max(0, e.clientY - d.y0);
    if (dy > TEAR_AT) return tearOff();
    if (!reducedRef.current) gsap.set(paper.current, { y: dy * 0.45 });
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!busy.current) gsap.to(paper.current, { y: 0, duration: reducedRef.current ? 0 : 0.5, ease: "elastic.out(1, 0.5)" });
  };

  const rows = print.lines;
  const sky0 = skyFor(0, items.length);
  return (
    <div ref={stage} data-no-web className={s.root} style={{ ["--sky-top" as string]: sky0.top, ["--sky-bottom" as string]: sky0.bottom }}>
      <div className={s.options} role="radiogroup" aria-label={label}>
        {items.map((sv, i) => (
          <label key={sv.key} className={`${s.option} ${i === selected ? s.optionOn : ""}`}>
            <input type="radio" name={group} className={s.radio} checked={i === selected} onChange={() => choose(i)} />
            {sv.title}
          </label>
        ))}
      </div>
      <div className={s.printer}>
        <div className={s.body} aria-hidden>
          <span className={s.led} />
          <span className={s.clock}>{clock(skyFor(selected, items.length).hour)}</span>
        </div>
        <svg className={s.blade} viewBox="0 0 280 8" preserveAspectRatio="none" aria-hidden>
          <polygon points={`0,0 280,0 ${Array.from({ length: 29 }, (_, i) => `${280 - i * 10},${i % 2 ? 8 : 3}`).join(" ")}`} />
        </svg>
        <div className={s.feed}>
          <div
            ref={paper}
            className={s.paper}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            role="group"
            aria-label="Receipt"
            aria-live="polite"
          >
            <p data-row className={s.title}>{rows[0].label}</p>
            <p data-row className={s.when}>{rows[1].label}</p>
            <hr data-row className={s.rule} />
            {rows.slice(2, -1).map((l) => (
              <p data-row key={l.label} className={s.row}>
                <span>{l.label}</span>
                <span>{l.value}</span>
              </p>
            ))}
            <hr data-row className={s.rule} />
            <p data-row className={`${s.row} ${s.total}`}>
              <span>{rows[rows.length - 1].label}</span>
              <span>{rows[rows.length - 1].value}</span>
              <span ref={stamp} className={s.ink} aria-hidden>
                {stampFor(items[print.service])}
              </span>
            </p>
            <div data-grip className={s.grip} aria-hidden />
          </div>
        </div>
      </div>
      <button type="button" className={`${s.tearBtn} hit`} onClick={tearOff}>
        Tear off
      </button>
    </div>
  );
}
