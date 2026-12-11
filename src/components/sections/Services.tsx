import { lazy, useSyncExternalStore } from "react";
import { services } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import ChapterHeader from "../type/ChapterHeader";
import LabSlot from "../lab/shared/LabSlot";
import { chapterOfSection } from "../../worlds/city/chapters";
import "./origin.css";
import "./technology.css";

// Loaded on demand; the cards' images are drawn (once the fonts are in) before they show.
const ServiceCards = lazy(() => import("./TechCards").then(async (m) => (await m.ready(), { default: m.ServiceCards })));
const PleatedStrip = lazy(() => import("../lab/PleatedStrip/PleatedStrip"));

const WIDE = "(min-width: 900px)";
const subscribe = (cb: () => void) => {
  const q = window.matchMedia(WIDE);
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
};
/** True on screens wide enough for the poster column beside the cards. */
const useWide = () => useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);

/**
 * The six services as plain cards, laid out exactly like the holo cards (same
 * boxes, same copy below) so nothing moves when those arrive; they stay if
 * the holo cards cannot load.
 */
function PlainCards() {
  return (
    <ul className="tech-services">
      {services.map((s, i) => (
        <li key={s.key} data-tour={`service-${i}`} className="tech-card">
          <div className="tech-plain">
            <article className="tech-face">
              <span className="tech-no" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <ul className="tech-tags" aria-label="Tags">
                {s.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <h3 className="tech-face-title">{s.title}</h3>
            </article>
            <p className="tech-caption">{s.copy}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Chapter 03, Spider Technology (first half): what I'm hired for, as six
 * tilted holo cards, with a pleated column of posters (services and stack)
 * beside them on wide screens while the camera circles the lab.
 */
export default function Services() {
  const wide = useWide();
  return (
    <section id="services" className="technology relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeader chapter={chapterOfSection("services")} />
      <ChapterHeading id="services" title="What I Build" caption="Six things I'm hired for." />

      <div className="tech-grid">
        <LabSlot fallback={<PlainCards />}>
          <ServiceCards />
        </LabSlot>
        {wide && (
          <aside className="tech-strip" aria-label="Posters of the services and the stack">
            <LabSlot>
              <PleatedStrip />
            </LabSlot>
          </aside>
        )}
      </div>
    </section>
  );
}
