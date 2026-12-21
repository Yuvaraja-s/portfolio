import { lazy, Suspense, useEffect, useRef } from "react";
import { profile, stats } from "../../data/resume";
import ChapterHeader from "../type/ChapterHeader";
import LabSlot from "../lab/shared/LabSlot";
import { chapterOfSection } from "../../worlds/city/chapters";
import { journeyRoute, journeySteps } from "./origin";
import { sectionLocal } from "./studio/rests";
import "./origin.css";
import "./studio/studio.css";

// Loaded on demand: the first download stays inside its budget.
const FocusReveal = lazy(() => import("../lab/FocusReveal/FocusReveal"));
const StepPath = lazy(() => import("../lab/StepPath/StepPath"));
const NightWindow = lazy(() => import("../lab/NightWindow/NightWindow"));
// The callouts ride the film: they load with it; until then (or without it) the numbers are a plain list.
const AboutCallouts = lazy(() => import("./studio/AboutCallouts"));

const STEPS = journeySteps();
const PATH = STEPS.map((st) => ({ title: st.title, text: st.detail }));
const ROUTE = journeyRoute();

/**
 * Chapter 02, the walk: the summary comes into focus over the walk film, then
 * the numbers ride on it, pinned to points in the frame; then the journey.
 */
export default function About() {
  const room = useRef<HTMLDivElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  // The summary rests first, then gives way to the callouts.
  useEffect(() => {
    const r = room.current;
    const s = summary.current;
    if (!r || !s || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const draw = () => {
      raf = 0;
      const b = r.getBoundingClientRect();
      const t = sectionLocal(b.top, b.height, window.innerHeight);
      const o = t < 0.32 ? 1 : Math.max(0, 1 - (t - 0.32) / 0.1);
      s.style.opacity = String(o);
      s.style.visibility = o > 0.02 ? "visible" : "hidden";
      r.dataset.phase = t < 0.36 ? "summary" : "numbers";
    };
    const queue = () => void (raf ||= requestAnimationFrame(draw));
    draw();
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
    };
  }, []);

  return (
    <section id="about" className="origin relative">
      <div ref={room} className="studio-rests" style={{ ["--rests-h" as string]: "320vh" }}>
        <div className="studio-rests-stage">
          <div className="studio-rests-head">
            <ChapterHeader chapter={chapterOfSection("about")} />
          </div>
          <div ref={summary} className="about-summary" data-tour="about-photo">
            <LabSlot fallback={<p className="origin-plain t-body">{profile.summary}</p>}>
              <FocusReveal text={profile.summary} mode="scroll" />
            </LabSlot>
          </div>
          <Suspense fallback={<PlainNumbers />}>
            <AboutCallouts />
          </Suspense>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 pb-32 sm:px-8">
        <h3 className="t-chapter-no mt-24">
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
      </div>
    </section>
  );
}

/** The numbers as a plain list, in the callouts' place. */
function PlainNumbers() {
  return (
    <div className="about-callouts" data-tour="about-stats" data-live="0">
      {stats.map((s) => (
        <div key={s.label} className="about-callout">
          <p className="about-stat">{s.value}</p>
          <p className="t-hud about-stat-label">{s.label}</p>
        </div>
      ))}
    </div>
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
