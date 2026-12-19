import { layersTopDown } from "../../sections/technology";

const LAYERS = layersTopDown();
const no = (i: number) => String(i + 1).padStart(2, "0");

/** The stack as plain copy: the count, and every layer with the one up now shown (all of them without motion). */
export function SkillsStill({ layer }: { layer: number }) {
  return (
    <div className="stack-copy" data-tour="stack-layers">
      <p className="t-hud stack-count">
        <span className="t-accent">{no(layer)}</span> / {no(LAYERS.length - 1)}
      </p>
      {LAYERS.map((l, i) => (
        <figure key={l.key} className="stack-layer" data-on={i === layer ? "1" : "0"}>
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
  );
}
