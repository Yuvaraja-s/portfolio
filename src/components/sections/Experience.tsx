import { lazy } from "react";
import { experience, profile } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";
import ChapterHeader from "../type/ChapterHeader";
import LabSlot from "../lab/shared/LabSlot";
import { chapterOfSection } from "../../worlds/city/chapters";
import "./mission.css";

// Loaded on demand; the roles below carry the same words, so its stand-in only holds the room.
const MissionPrinter = lazy(() => import("./MissionPrinter"));

const no = (i: number) => String(i + 1).padStart(2, "0");

/**
 * Chapter 05, The Final Mission (first half): every role, newest first, as
 * editorial rows, with the mission log printing beside them while the storm
 * builds over the hero's roof.
 */
export default function Experience() {
  return (
    <section id="experience" className="mission relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeader chapter={chapterOfSection("experience")} />
      <ChapterHeading id="experience" title="Experience" caption="Where I have shipped production code." />

      <div className="mission-grid">
        <ol className="mission-roles">
          {experience.map((job, i) => (
            <li key={job.role + job.period} data-tour={`job-${i}`} className="mission-role">
              <Reveal>
                <div className="mission-row">
                  <span className="mission-no t-chapter" aria-hidden>
                    {no(i)}
                  </span>
                  <div className="mission-body">
                    <h3 className="mission-title t-section">{job.role}</h3>
                    <p className="mission-meta t-hud">
                      <span>{job.company}</span>
                      <span>{job.location}</span>
                      <span>{job.period}</span>
                    </p>
                    <p className="mission-blurb t-body">{job.blurb}</p>
                    <ul className="mission-bullets">
                      {job.bullets.map((b) => (
                        <li key={b} className="t-body">
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>

        <aside className="mission-log" aria-label="Mission log">
          <p className="mission-log-label t-hud">Mission log</p>
          <div className="mission-printer">
            <LabSlot fallback={<div className="mission-printer-plain" aria-hidden />}>
              <MissionPrinter />
            </LabSlot>
          </div>
          <a className="mission-cv t-hud" href={profile.resumeUrl} download>
            <span>Download résumé</span>
            <span className="mission-cv-arrow" aria-hidden>
              ↓
            </span>
          </a>
        </aside>
      </div>
    </section>
  );
}
