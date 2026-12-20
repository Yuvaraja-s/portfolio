import { lazy } from "react";
import { certifications, education } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";
import LabSlot from "../lab/shared/LabSlot";
import { certSheets } from "./mission";
import "./mission.css";

// Loaded on demand; the list beside it carries every certificate and its link, so its stand-in only holds the room.
const CrumpleReveal = lazy(() => import("../lab/CrumpleReveal/CrumpleReveal"));
// Once: the desk rebuilds its paper whenever it is handed new sheets.
const SHEETS = certSheets();

/**
 * Chapter 05, The Final Mission (second half): the degree, every certificate
 * with its link, and the certificates' pictures as paper balls on a desk
 * that smooth out when chosen.
 */
export default function EducationCerts() {
  return (
    <section id="education" className="mission relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeading
        id="education"
        title="Training"
        caption="Engineering fundamentals first, then deliberate practice in full-stack and applied AI."
      />

      <div className="mission-grid mission-grid-certs">
        <div className="mission-training">
          <Reveal>
            <article data-tour="education-card" className="mission-degree">
              <p className="t-hud">{education.period}</p>
              <h3 className="mission-title t-section">{education.degree}</h3>
              <p className="mission-school t-hud">{education.school}, {education.university}</p>
              <p className="mission-blurb t-body">{education.note}</p>
            </article>
          </Reveal>

          <ol className="mission-certs">
            {certifications.map((c, i) => (
              <li key={c.title} data-tour={`cert-${i}`} className="mission-cert">
                <Reveal delay={i * 0.05}>
                  <h3 className="mission-cert-title">{c.title}</h3>
                  <p className="mission-meta t-hud">
                    <span>{c.issuer}</span>
                    <span>{c.year}</span>
                  </p>
                  <p className="mission-cert-note t-body">{c.note}</p>
                  {c.certUrl && (
                    <a href={c.certUrl} target="_blank" rel="noreferrer" className="mission-link t-hud">
                      View certificate <span aria-hidden>↗</span>
                    </a>
                  )}
                </Reveal>
              </li>
            ))}
          </ol>
        </div>

        <div className="mission-desk">
          <LabSlot fallback={<div className="mission-desk-plain" aria-hidden />}>
            <CrumpleReveal sheets={SHEETS} />
          </LabSlot>
        </div>
      </div>
    </section>
  );
}
