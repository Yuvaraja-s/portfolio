import { useEffect, useRef } from "react";
import { stats } from "../../../data/resume";
import { studioBus } from "../../../worlds/studio/bus";
import { pinToScreen } from "../../../worlds/studio/cover";
import { defaultPin, pinAt, type PinTrack } from "./callouts";
import { sectionLocal } from "./rests";

const FILM = "walk";

/**
 * The four numbers, each pinned by a hairline to a point that moves with the
 * walk film; labels sit on the copy side. Without the live film (stills,
 * no WebGL) they are a plain list.
 */
export default function AboutCallouts() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".about-callout"));
    const lines = Array.from(el.querySelectorAll<SVGLineElement>("line"));
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const now = studioBus.now;
      const live = now.film === FILM;
      el.dataset.live = live ? "1" : "0";
      if (!live) return;
      const tracks = Array.isArray(now.pins) ? (now.pins as PinTrack[]) : null;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const room = el.closest(".studio-rests")?.getBoundingClientRect();
      const t = room ? sectionLocal(room.top, room.height, vh) : 0;
      cards.forEach((c, i) => {
        const p = tracks ? tracks[i] && pinAt(tracks[i], now.frame) : defaultPin(i, cards.length, t, vw < 768);
        const on = !!p;
        c.dataset.on = on ? "1" : "0";
        lines[i].style.opacity = on ? "1" : "0";
        if (!p) return;
        const [x, y] = pinToScreen(p, vw, vh, now.aspect);
        // Phones: the chapter title card fills the top, so the numbers keep below it.
        const ly = Math.min(vh * 0.82, Math.max(vh * (vw < 768 ? 0.45 : 0.18), y + (i - 1.5) * 26));
        const lx = vw - Math.min(vw * 0.06, 96) - c.offsetWidth;
        c.style.transform = `translate3d(${lx}px, ${ly - c.offsetHeight / 2}px, 0)`;
        lines[i].setAttribute("x1", String(x));
        lines[i].setAttribute("y1", String(y));
        lines[i].setAttribute("x2", String(lx - 12));
        lines[i].setAttribute("y2", String(ly));
      });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div ref={box} className="about-callouts" data-tour="about-stats" data-live="0">
      <svg className="about-lines" aria-hidden>
        {stats.map((s) => (
          <g key={s.label}>
            <line />
          </g>
        ))}
      </svg>
      {stats.map((s) => (
        <div key={s.label} className="about-callout" data-on="0">
          <p className="about-stat">{s.value}</p>
          <p className="t-hud about-stat-label">{s.label}</p>
        </div>
      ))}
    </div>
  );
}
