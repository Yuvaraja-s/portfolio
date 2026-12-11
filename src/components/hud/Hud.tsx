import { CITY_CHAPTERS } from "../../worlds/city/chapters";
import ChapterProgress from "./ChapterProgress";
import Cursor from "./Cursor";
import { useEffect, useRef } from "react";
import { readStation, world } from "../../lib/world";
import { readingAt } from "../../worlds/city/camera/reading";
import { senseAlert } from "./sense";
import { useChapter } from "./useChapter";
import "./hud.css";

/** The city's heads-up display: location, system status, scene and chapter progress, plus the reticle. */
export default function Hud() {
  const index = useChapter();
  const hud = useRef<HTMLDivElement>(null);
  // The corner readouts step aside while a section is being read, so copy never runs under them.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      if (hud.current) hud.current.dataset.reading = readingAt(readStation()) > 0.5 ? "on" : "off";
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <>
      <div ref={hud} className="hud" aria-hidden data-hud data-reading="off">
        <div className="hud-corner hud-tl t-hud">
          <span className="hud-value">NEW YORK CITY</span>
          <span>
            LOCATION COORDINATES <span className="hud-value">40.7128° N 74.0060° W</span>
          </span>
        </div>
        <div className="hud-corner hud-tr t-hud">
          <SenseStatus />
          <span>WEB SHOOTER READY</span>
        </div>
        <div className="hud-corner hud-bl t-hud">
          <span>SCENE STATUS</span>
          <span className="hud-value" data-scene-status>
            {CITY_CHAPTERS[index].title}
          </span>
        </div>
        <ChapterProgress index={index} />
      </div>
      <Cursor />
    </>
  );
}

/** "SYSTEM ONLINE", flipping to "SIXTH SENSE" in red while the hero senses the pointer (world.sense > 0.6). */
function SenseStatus() {
  const el = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let on = false, raf = 0;
    const tick = () => {
      const next = senseAlert(world.sense, on);
      if (next !== on && el.current && text.current) {
        on = next;
        el.current.dataset.sense = on ? "on" : "off";
        text.current.textContent = on ? "SIXTH SENSE" : "SYSTEM ONLINE";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <span ref={el} className="hud-value hud-status" data-sense="off">
      <span className="hud-dot" />
      <span ref={text}>SYSTEM ONLINE</span>
    </span>
  );
}
