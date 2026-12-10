import { Award, ExternalLink, GraduationCap } from "lucide-react";
import { certifications, education } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";

/** The degree, then one row per certificate. */
export default function EducationCerts() {
  return (
    <section id="education" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeading
        id="education"
        title="Training"
        caption="Engineering fundamentals first, then deliberate practice in full-stack and applied AI."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Reveal>
          <article data-tour="education-card" className="glass h-full p-7 sm:p-9">
            <div className="flex items-center justify-between">
              <GraduationCap size={22} strokeWidth={1.6} className="text-web-champagne" />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-mist">{education.period}</span>
            </div>
            <h3 className="mt-6 font-display text-2xl text-paper sm:text-3xl">{education.degree}</h3>
            <p className="mt-2 text-sm text-web-champagne">{education.school}</p>
            <p className="mt-5 text-sm leading-relaxed text-mist sm:text-base">{education.note}</p>
          </article>
        </Reveal>

        <ol className="glass divide-y divide-ink-700/80">
          {certifications.map((c, i) => (
            <li key={c.title} data-tour={`cert-${i}`}>
              <Reveal delay={i * 0.05}>
                <div className="flex gap-4 p-6">
                  <Award size={18} strokeWidth={1.6} className="mt-1 shrink-0 text-mist" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="font-display text-base text-paper sm:text-lg">{c.title}</h3>
                      <span className="font-mono text-[11px] text-mist">
                        {c.issuer} · {c.year}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-mist">{c.note}</p>
                    {c.certUrl && (
                      <a
                        href={c.certUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="hit mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-web-champagne underline-offset-4 hover:underline"
                      >
                        View certificate <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
