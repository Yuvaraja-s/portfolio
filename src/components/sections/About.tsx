import { profile, stats, yearsExperience } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";
import ChapterHeader from "../type/ChapterHeader";
import { chapterOfSection } from "../../worlds/city/chapters";

const FACTS: [string, string][] = [
  ["Stack", profile.subtitle],
  ["Shipping", `${yearsExperience}+ years in production`],
  ["Trained as", "Mechanical engineer"],
  ["Based in", "Coimbatore, India"],
  ["Now", "Web3 + AI at Thai Green Power"],
];

/** Who I am: portrait, summary, the facts and four numbers. */
export default function About() {
  return (
    <section id="about" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeader chapter={chapterOfSection("about")} />
      <ChapterHeading
        id="about"
        title="Built End to End"
        caption="From mechanical engineering to production Web3 systems."
      />

      <div className="grid gap-10 md:grid-cols-[minmax(0,300px)_1fr] md:items-start">
        <Reveal>
          <figure data-tour="about-photo" className="glass mx-auto w-full max-w-[300px] overflow-hidden p-2">
            <img
              src={profile.photoUrl}
              alt={profile.name}
              draggable={false}
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] w-full rounded-[0.9rem] object-cover"
            />
            <figcaption className="flex items-baseline justify-between px-2 pb-1 pt-3">
              <span className="font-display text-lg text-paper">{profile.name}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist">Coimbatore</span>
            </figcaption>
          </figure>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="glass p-7 sm:p-10">
            <p className="text-balance text-base leading-relaxed text-paper/90 sm:text-lg">{profile.summary}</p>

            <dl className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {FACTS.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 border-b border-ink-700/80 pb-2">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist">{k}</dt>
                  <dd className="text-right text-sm text-paper">{v}</dd>
                </div>
              ))}
            </dl>

            <div data-tour="about-stats" className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label}>
                  <p className="font-display text-4xl leading-none text-paper sm:text-5xl">{s.value}</p>
                  <p className="mt-2 text-xs leading-snug text-mist">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
