import { useEffect, useRef } from "react";
import { audio } from "../../lib/audio";
import { readStation, SECTION_IDS, world } from "../../lib/world";
import { chapterReadout, formatDepth } from "../chapters";
import { DIVE_CHAPTERS } from "./chapters";
import { depthAtStation, depthNorm } from "./depth";

/** Chapter ticks on the gauge (the surface and contact share the top). */
const TICKS = SECTION_IDS.slice(1, -1).map((id) => ({ id, at: depthNorm(DIVE_CHAPTERS[id].depth) }));

/**
 * The Dive's progress bar: how deep you are. A slim vertical gauge on the
 * right edge (a one-line pill on phones). Reads scroll directly, so it works
 * without WebGL too; with no live scene it also sets how muffled the music is.
 */
export default function DepthGauge() {
  const label = useRef<HTMLParagraphElement>(null);
  const pill = useRef<HTMLParagraphElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    let lastText = "";
    let sentDepth = -1;
    const update = () => {
      raf = 0;
      const s = readStation();
      const nearest = Math.round(s);
      const parked = Math.abs(s - nearest) < 0.02;
      const depth = depthAtStation(s);
      const id = SECTION_IDS[Math.min(SECTION_IDS.length - 1, Math.max(0, nearest))];
      const text = parked ? chapterReadout(id) : `${formatDepth(depth)} · ${DIVE_CHAPTERS[id].label}`;
      if (text !== lastText) {
        lastText = text;
        if (label.current) label.current.textContent = text;
        if (pill.current) pill.current.textContent = text;
      }
      const norm = depthNorm(depth);
      if (marker.current) marker.current.style.transform = `translateY(${(norm * 100).toFixed(2)}cqh)`;
      // While the scene drives the music, forget what was sent: after a hand-back the next reading always goes out.
      if (world.sceneLive) sentDepth = -1;
      else if (Math.abs(norm - sentDepth) > 0.005) {
        sentDepth = norm;
        audio.setDepth(norm);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    // Layout settles after fonts and images load: read again a moment later.
    const late = window.setTimeout(update, 800);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(late);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <>
      {/* desktop: vertical gauge */}
      <div aria-hidden className="pointer-events-none fixed right-4 top-1/2 z-[70] hidden -translate-y-1/2 items-start gap-2.5 sm:flex">
        <p
          ref={label}
          data-depth-gauge
          className="h-[42vh] rotate-180 whitespace-nowrap text-left font-mono text-[10px] uppercase tracking-[0.18em] text-mist [writing-mode:vertical-rl]"
        />
        <div className="relative h-[42vh] w-px bg-paper/15 [container-type:size]">
          {TICKS.map((t) => (
            <span key={t.id} className="absolute -left-1 h-px w-2 bg-paper/25" style={{ top: `${t.at * 100}%` }} />
          ))}
          <span ref={marker} className="absolute -left-[3px] top-0 h-[7px] w-[7px] -translate-y-1/2 rounded-full bg-web-champagne shadow-[0_0_12px_rgba(217,222,230,0.6)]" />
        </div>
      </div>
      {/* phones: one line under the navbar */}
      <p
        ref={pill}
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-[76px] z-[70] -translate-x-1/2 whitespace-nowrap rounded-full border border-paper/10 bg-ink-950/60 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-mist backdrop-blur sm:hidden"
      />
    </>
  );
}
