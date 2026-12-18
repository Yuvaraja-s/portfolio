import { experience, profile } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import ChapterHeader from "../type/ChapterHeader";
import { chapterOfSection } from "../../worlds/city/chapters";
import Rests from "./studio/Rests";

/**
 * Chapter 05: the passage. Every role, newest first, comes to rest in turn
 * — role, then company and period — while the passage film plays behind;
 * what was done there opens on demand.
 */
export default function Experience() {
  return (
    <section id="experience" className="studio-rests" style={{ ["--rests-h" as string]: `${experience.length * 110 + 100}vh` }}>
      <div className="studio-rests-head">
        <ChapterHeader chapter={chapterOfSection("experience")} />
        <ChapterHeading id="experience" title="Experience" caption="Where I have shipped production code." />
      </div>
      <a className="studio-rests-cv" href={profile.resumeUrl} download>
        Download résumé ↓
      </a>
      <Rests
        keys={experience.map((j) => j.role + j.period)}
        items={experience.map((job, i) => (
          <article data-tour={`job-${i}`}>
            <h3 className="studio-rest-title">{job.role}</h3>
            <p className="studio-rest-meta">
              <b>{job.company}</b> · {job.period}
            </p>
            <details>
              <summary>What I did there</summary>
              <div>
                <p>{job.blurb}</p>
                <ul>
                  {job.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <p className="t-hud mt-3 text-mist">{job.location}</p>
              </div>
            </details>
          </article>
        ))}
      />
    </section>
  );
}
