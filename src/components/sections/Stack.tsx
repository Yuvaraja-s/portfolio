import { lazy } from "react";
import ChapterHeading from "../ui/ChapterHeading";
import LabSlot from "../lab/shared/LabSlot";
import { RING_SKILLS, layersTopDown } from "./technology";
import "./origin.css";
import "./technology.css";

const StackCards = lazy(() => import("./TechCards").then(async (m) => (await m.ready(), { default: m.StackCards })));

const LAYERS = layersTopDown();

/**
 * The stack as plain copy, laid out like the ring and the layer cards (same
 * boxes) so nothing moves when they arrive; it stays if they cannot load.
 */
function PlainStack() {
  return (
    <>
      <div className="tech-ring">
        <div className="tech-ring-plain">
          <ul aria-label="Skills on the holo ring">
            {RING_SKILLS.map((s) => (
              <li key={s} className="chip">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="tech-layers">
        <div className="tech-layers-plain">
          <div>
            {LAYERS.map((l, i) => (
              <figure key={l.key} data-tour={`stack-layer-${l.key}`}>
                <div className="tech-mark">
                  <span className="t-hud">Layer {String(i + 1).padStart(2, "0")}</span>
                  <h3>{l.label}</h3>
                </div>
                <figcaption>{`${l.blurb}\n${l.skills.join(" · ")}`}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/** Chapter 03, Spider Technology (second half): the stack, as a holo ring of skills and six layer cards. */
export default function Stack() {
  return (
    <section id="stack" className="technology relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeading id="stack" title="My Stack" caption="Each layer of the stack, and the tools in it." />
      <LabSlot fallback={<PlainStack />}>
        <StackCards />
      </LabSlot>
    </section>
  );
}
