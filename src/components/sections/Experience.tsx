import { experience } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";
import ChapterHeader from "../type/ChapterHeader";
import { chapterOfSection } from "../../worlds/city/chapters";

/** Every role, newest first, on one vertical line. */
export default function Experience() {
  return (
    <section id="experience" className="relative mx-auto max-w-5xl px-5 py-32 sm:px-8">
      <ChapterHeader chapter={chapterOfSection("experience")} />
      <ChapterHeading id="experience" title="Experience" caption="Where I have shipped production code." />

      <ol className="relative space-y-6 border-l border-ink-700/80 pl-6 sm:pl-10">
        {experience.map((job, i) => (
          <li key={job.role + job.period} data-tour={`job-${i}`} className="relative">
            <span
              aria-hidden
              className={`absolute -left-[29px] top-8 h-2.5 w-2.5 rounded-full sm:-left-[45px] ${i === 0 ? "bg-web-champagne" : "border border-mist bg-ink-950"}`}
            />
            <Reveal>
              <article className="glass p-6 sm:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <h3 className="font-display text-xl text-paper sm:text-2xl">{job.role}</h3>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mist">{job.period}</p>
                </div>
                <p className="mt-1 text-sm text-web-champagne">
                  {job.company} <span className="text-mist">· {job.location}</span>
                </p>
                <p className="mt-1 text-sm text-mist">{job.blurb}</p>
                <ul className="mt-5 space-y-2.5">
                  {job.bullets.map((b) => (
                    <li key={b} className="flex gap-3 text-sm leading-relaxed text-paper/85">
                      <span aria-hidden className="mt-[0.6em] h-px w-3 shrink-0 bg-mist/60" />
                      {b}
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
