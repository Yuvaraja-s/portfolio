import { lazy } from "react";
import { profile, stats, yearsExperience } from "../../data/resume";
import Reveal from "../ui/Reveal";
import ChapterHeader from "../type/ChapterHeader";
import LabSlot from "../lab/shared/LabSlot";
import { chapterOfSection } from "../../worlds/city/chapters";
import { journeyRoute, journeySteps } from "./origin";
import "./origin.css";

// Loaded on demand: the first download stays inside its budget.
const FocusReveal = lazy(() => import("../lab/FocusReveal/FocusReveal"));
const StepPath = lazy(() => import("../lab/StepPath/StepPath"));
const NightWindow = lazy(() => import("../lab/NightWindow/NightWindow"));

const FACTS: [string, string][] = [
  ["Stack", profile.subtitle],
  ["Shipping", `${yearsExperience}+ years in production`],
  ["Trained as", "Mechanical engineer"],
  ["Based in", "Coimbatore, India"],
  ["Now", "Web3 + AI at Thai Green Power"],
];

const STEPS = journeySteps();
const PATH = STEPS.map((st) => ({ title: st.title, text: st.detail }));
const ROUTE = journeyRoute();

/**
 * Chapter 02, The Origin: the summary coming into focus word by word, the
 * portrait and the numbers, then the journey as a path and as a night-train
 * ticket whose window shows the city passing.
 */
export default function About() {
  return (
    <section id="about" className="origin relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeader chapter={chapterOfSection("about")} />

      <div className="origin-reveal t-plate">
        <LabSlot fallback={<p className="origin-plain t-body">{profile.summary}</p>}>
          <FocusReveal text={profile.summary} mode="scroll" />
        </LabSlot>
      </div>

      <div className="mt-16 grid gap-10 md:grid-cols-[minmax(0,300px)_1fr] md:items-start">
        <Reveal>
          <figure data-tour="about-photo" className="origin-panel mx-auto w-full max-w-[300px] overflow-hidden p-2">
            <img
              src={profile.photoUrl}
              alt={profile.name}
              draggable={false}
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] w-full rounded-[0.6rem] object-cover"
            />
            <figcaption className="flex items-baseline justify-between px-2 pb-1 pt-3">
              <span className="t-section origin-caption">{profile.name}</span>
              <span className="t-hud">Coimbatore</span>
            </figcaption>
          </figure>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="origin-panel p-7 sm:p-10">
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {FACTS.map(([k, v]) => (
                <div key={k} className="origin-fact flex items-baseline justify-between gap-4 pb-2">
                  <dt className="t-hud">{k}</dt>
                  <dd className="t-body text-right !text-sm">{v}</dd>
                </div>
              ))}
            </dl>

            <div data-tour="about-stats" className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label}>
                  <p className="origin-stat">{s.value}</p>
                  <p className="t-body mt-2 !text-xs !leading-snug">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>

      <h3 className="t-chapter-no t-plate mt-24">
        <span className="t-accent">02</span> · THE JOURNEY
      </h3>
      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center">
        <div className="origin-path">
          <LabSlot fallback={<JourneyList />}>
            <StepPath steps={PATH} />
          </LabSlot>
        </div>
        <div className="origin-ticket">
          <LabSlot>
            <NightWindow route={ROUTE} scenery="city" />
          </LabSlot>
        </div>
      </div>
    </section>
  );
}

/** The journey as a plain list: while the path loads, or if it cannot. */
function JourneyList() {
  return (
    <ol className="origin-plain grid gap-6">
      {STEPS.map((st) => (
        <li key={st.title}>
          <p className="t-section !text-2xl">{st.title}</p>
          <p className="t-body mt-1">{st.detail}</p>
        </li>
      ))}
    </ol>
  );
}
