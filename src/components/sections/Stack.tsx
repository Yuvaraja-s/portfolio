import { useEffect, useRef, useState } from "react";
import ChapterHeading from "../ui/ChapterHeading";
import { layersTopDown } from "./technology";
import { orbitAt } from "../../worlds/studio/bust/orbit";
import { studioBus } from "../../worlds/studio/bus";
import { sectionLocal } from "./studio/rests";
import Island from "../three-d/Island";
import { SkillsStill } from "../three-d/skills/SkillsStill";
import { activeLayer, bustOut } from "../three-d/skills/keys";
import "./studio/studio.css";

const LAYERS = layersTopDown();
/** Where the keys take over from the bust; the layers then run through the rest of the room. */
const KEYS_FROM = 0.22;

/**
 * Chapter 03: the stack. The obsidian bust opens the chapter in the canvas
 * behind, then sinks away and hands the stage to six glass keys over a
 * field of blocks: scrolling, or pressing a key, brings each layer up, its
 * name huge behind and its tools raised on the field.
 */
export default function Stack() {
  const room = useRef<HTMLDivElement>(null);
  const [scrollKey, setScrollKey] = useState(0);
  const [pressed, setPressed] = useState<{ layer: number; at: number } | null>(null);
  const key = activeLayer(scrollKey, pressed);
  const shown = useRef(key);
  shown.current = key;
  useEffect(() => {
    const r = room.current;
    if (!r) return;
    let raf = 0;
    let last = -1;
    const draw = () => {
      raf = 0;
      const b = r.getBoundingClientRect();
      const local = sectionLocal(b.top, b.height, window.innerHeight);
      const k = local < KEYS_FROM ? 0 : orbitAt((local - KEYS_FROM) / (1 - KEYS_FROM), LAYERS.length).key;
      studioBus.stack = { local, label: LAYERS[shown.current].label, out: bustOut(local) };
      if (k !== last) setScrollKey((last = k));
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
  // The giant word behind follows the layer shown, pressed or scrolled.
  useEffect(() => {
    studioBus.stack = { ...studioBus.stack, label: LAYERS[key].label };
  }, [key]);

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
          <Island
            className="stack-island"
            still={<SkillsStill layer={key} />}
            load={() => import("../three-d/skills/SkillKeys")}
            props={{ layer: key, onLayer: (i: number) => setPressed({ layer: i, at: scrollKey }) }}
          />
        </div>
      </div>
    </section>
  );
}
