import { stackLayers } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";

/** The stack, top to bottom: each layer with its tools. */
const LAYERS = [...stackLayers].reverse();

export default function Stack() {
  return (
    <section id="stack" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeading id="stack" title="My Stack" caption="Each layer of the stack, and the tools in it." />

      <ol className="glass divide-y divide-ink-700/80 overflow-hidden">
        {LAYERS.map((l, i) => (
          <li key={l.key} data-tour={`stack-layer-${l.key}`}>
            <Reveal delay={i * 0.04}>
              <div className="grid gap-4 p-6 sm:p-7 md:grid-cols-[minmax(0,15rem)_1fr] md:gap-10">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist">Layer {String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-2 font-display text-xl text-paper">{l.label}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{l.blurb}</p>
                </div>
                <ul className="flex flex-wrap content-start gap-2">
                  {l.skills.map((s) => (
                    <li key={s} className="chip">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
