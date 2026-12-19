import { useEffect, useRef, useState } from "react";
import ChapterHeading from "../ui/ChapterHeading";
import { layersTopDown } from "./technology";
import { orbitAt } from "../../worlds/studio/bust/orbit";
import { studioBus } from "../../worlds/studio/bus";
import { sectionLocal } from "./studio/rests";
import Island from "../three-d/Island";
import { SkillsStill } from "../three-d/skills/SkillsStill";
import "./studio/studio.css";

const LAYERS = layersTopDown();
const no = (i: number) => String(i + 1).padStart(2, "0");

/**
 * Chapter 03: the stack. An obsidian bust turns once through the chapter in
 * the canvas behind; each layer comes up in turn — its name huge behind the
 * bust, its tools listed here on the copy side.
 */
export default function Stack() {
  const room = useRef<HTMLDivElement>(null);
  const [key, setKey] = useState(0);
  useEffect(() => {
    const r = room.current;
    if (!r) return;
    let raf = 0;
    let last = -1;
    const draw = () => {
      raf = 0;
      const b = r.getBoundingClientRect();
      const local = sectionLocal(b.top, b.height, window.innerHeight);
      const k = orbitAt(local, LAYERS.length).key;
      studioBus.stack = { local, label: LAYERS[k].label };
      if (k !== last) setKey((last = k));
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
  }, []);

  return (
    <section id="stack" className="relative">
      <div ref={room} className="studio-rests" style={{ ["--rests-h" as string]: `${LAYERS.length * 70 + 100}vh` }}>
        <div className="studio-rests-stage">
          <div className="studio-rests-head">
            <ChapterHeading id="stack" title="My Stack" caption="Each layer of the stack, and the tools in it." />
          </div>
          <p aria-hidden className="stack-word">
            {LAYERS[key].label}
          </p>
          <div className="stack-copy" data-tour="stack-layers">
            <p className="t-hud stack-count">
              <span className="t-accent">{no(key)}</span> / {no(LAYERS.length - 1)}
            </p>
            {LAYERS.map((l, i) => (
              <figure key={l.key} className="stack-layer" data-on={i === key ? "1" : "0"}>
                <h3 className="stack-name">{l.label}</h3>
                <p className="stack-blurb">{l.blurb}</p>
                <ul className="stack-tools">
                  {l.skills.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </figure>
            ))}
          </div>
        </div>
      </div>
      <StackBoard />
    </section>
  );
}

/**
 * After the bust: the stack as six glass keys over a field of blocks. Pressing
 * a key (or the arrow keys) brings that layer's tools up on the field. Only
 * where the 3D piece can run; elsewhere the list above already says it all.
 */
function StackBoard() {
  const [layer, setLayer] = useState(0);
  return (
    <div className="stack-board">
      <Island
        className="stack-island"
        still={<SkillsStill layer={layer} />}
        load={() => import("../three-d/skills/SkillKeys")}
        props={{ layer, onLayer: setLayer }}
      />
    </div>
  );
}
