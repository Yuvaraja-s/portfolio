import { useEffect, useMemo, useRef, useState } from "react";
import { sectionLocal } from "../../sections/studio/rests";
import { scrollToY } from "../../../hooks/useLenis";
import { progressAt, railAt, stackPose, timeEntries, type TimeEntry } from "./entries";
import "./TimeStack.css";

const YEARS = Array.from({ length: 11 }, (_, i) => 2026 - i);

/** A card's picture: the certificate where there is one, else the year, big, in lime on graphite. */
function Face({ e }: { e: TimeEntry }) {
  return e.image ? (
    <img src={e.image} alt="" loading="lazy" decoding="async" />
  ) : (
    <div className="time-face" aria-hidden>
      <span>{e.year}</span>
      <small>{e.place}</small>
    </div>
  );
}

/** Where on the rail (0 top … 1 bottom) a moment in the stack sits, between its two neighbours. */
function railFor(entries: TimeEntry[], progress: number): number {
  const i = Math.min(entries.length - 1, Math.floor(progress));
  const j = Math.min(entries.length - 1, i + 1);
  const at = (e: TimeEntry) => railAt(e.year + (e.month ? (e.month - 1) / 12 : 0));
  return at(entries[i]) + (at(entries[j]) - at(entries[i])) * (progress - i);
}

/**
 * Experience as a stack of dated cards receding into fog, newest in front.
 * Scrolling through the section walks back in time: the front card comes
 * toward you and fades past, the next sharpens out of the fog. The rail of
 * dates on the right follows, and each date takes you to its card.
 */
export default function TimeStack() {
  const entries = useMemo(() => timeEntries(), []);
  const n = entries.length;
  const box = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const marker = useRef<HTMLSpanElement>(null);
  const [front, setFront] = useState(0);

  useEffect(() => {
    const section = box.current?.closest("section");
    if (!section) return;
    let raf = 0;
    const draw = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const p = progressAt(sectionLocal(r.top, r.height, window.innerHeight), n);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const s = stackPose(i - p);
        el.style.transform = `translate3d(-50%, ${s.y}px, ${s.z}px) scale(${s.scale})`;
        el.style.opacity = String(s.opacity);
        el.style.filter = s.blur > 0.05 ? `blur(${s.blur.toFixed(2)}px)` : "none";
        el.style.visibility = s.opacity > 0.01 ? "visible" : "hidden";
        el.style.zIndex = String(100 - Math.round(Math.abs(i - p) * 10));
      });
      if (marker.current) marker.current.style.top = `${railFor(entries, p) * 100}%`;
      setFront(Math.min(n - 1, Math.round(p)));
    };
    const queue = () => void (raf ||= requestAnimationFrame(draw));
    draw();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [entries, n]);

  const go = (i: number) => {
    const section = box.current?.closest("section");
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const run = section.offsetHeight - window.innerHeight;
    scrollToY(top + (run * i) / (n - 1) + 1, 1.1);
  };

  const e = entries[front];
  return (
    <div ref={box} className="time-stack">
      <div className="time-cards" aria-hidden>
        {entries.map((it, i) => (
          <div key={it.key} ref={(el) => (cards.current[i] = el)} className="time-card" style={{ transform: `translate3d(-50%, ${stackPose(i).y}px, ${stackPose(i).z}px) scale(${stackPose(i).scale})`, opacity: stackPose(i).opacity }}>
            <Face e={it} />
            <span className="time-card-date t-hud">{it.date}</span>
          </div>
        ))}
      </div>

      <article className="time-caption" aria-live="polite">
        <span className="t-hud time-caption-date">{e.date}</span>
        <h3>{e.title}</h3>
        <p className="time-caption-meta">
          <b>{e.place}</b> · {e.period}
        </p>
        <p className="time-caption-note">{e.note}</p>
        {e.details && (
          <details key={e.key}>
            <summary>What I did there</summary>
            <ul>
              {e.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </details>
        )}
      </article>

      <nav className="time-rail" aria-label="Experience by date">
        <div className="time-rail-line">
          {YEARS.map((y) => (
            <span key={y} className="time-rail-tick" style={{ top: `${railAt(y) * 100}%` }} aria-hidden />
          ))}
          {entries.map((it, i) => (
            <button
              key={it.key}
              type="button"
              className="time-rail-date t-hud"
              aria-current={i === front ? "true" : undefined}
              style={{ top: `${railAt(it.year + (it.month ? (it.month - 1) / 12 : 0)) * 100}%` }}
              onClick={() => go(i)}
            >{it.date}</button>
          ))}
          <span ref={marker} className="time-rail-marker" aria-hidden />
        </div>
      </nav>
    </div>
  );
}
