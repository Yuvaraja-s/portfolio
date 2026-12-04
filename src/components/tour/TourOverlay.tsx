import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Mail, Pause, Play, RotateCcw, X } from "lucide-react";
import { profile } from "../../data/resume";
import { tour, tourSteps, useTour } from "../../lib/tour";
import { sectionScrollTarget } from "../../lib/world";
import { getLenis, scrollToY } from "../../hooks/useLenis";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const AvatarStage = lazy(() => import("./AvatarStage"));

const CHAR_MS = 24;

/** Typewriter reveal; reports when the full line is on screen. */
function useTypewriter(text: string, run: boolean, instant: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!run) {
      setCount(0);
      return;
    }
    if (instant) {
      setCount(text.length);
      return;
    }
    setCount(0);
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          window.clearInterval(id);
          return c;
        }
        return c + 1;
      });
    }, CHAR_MS);
    return () => window.clearInterval(id);
  }, [text, run, instant]);
  return { shown: text.slice(0, count), done: count >= text.length };
}

/**
 * The guided tour: cinematic letterbox, chapter title cards, a 3D avatar
 * guide with a speech bubble, and a director that flies the page (and so
 * the scroll-driven 3D camera) from chapter to chapter.
 */
export default function TourOverlay() {
  const t = useTour();
  const reduced = usePrefersReducedMotion();
  const step = tourSteps[t.step];
  const talking = t.active && t.phase === "talk";
  const { shown, done } = useTypewriter(step.line, talking, reduced);
  const [everStarted, setEverStarted] = useState(false);
  const bubbleRef = useRef<HTMLDivElement>(null);

  // Cinematic chrome + scroll lock while touring.
  useEffect(() => {
    document.documentElement.classList.toggle("touring", t.active);
    const lenis = getLenis();
    if (t.active) {
      setEverStarted(true);
      lenis?.stop();
      bubbleRef.current?.focus({ preventScroll: true });
    } else {
      lenis?.start();
    }
  }, [t.active]);

  // Director: fly to the current chapter, then hand over to the narration.
  useEffect(() => {
    if (!t.active || t.phase !== "travel") return;
    const startedFor = t.step;
    const y = sectionScrollTarget(tourSteps[t.step].id);
    const distance = Math.abs(window.scrollY - y);
    const duration = reduced ? 0 : Math.min(3.4, 1.6 + distance / 2200);
    const arrive = () => {
      const now = tour.get();
      if (now.active && now.step === startedFor && now.phase === "travel") tour.arrived();
    };
    scrollToY(y, duration, arrive);
    // Safety net in case the scroll engine drops the completion callback.
    const fallback = window.setTimeout(arrive, duration * 1000 + 400);
    return () => window.clearTimeout(fallback);
  }, [t.active, t.step, t.phase, reduced]);

  // Auto-advance once the line has been read.
  useEffect(() => {
    if (!talking || !done || !t.playing) return;
    const hold = 2200 + step.line.length * 12;
    const id = window.setTimeout(() => tour.next(), hold);
    return () => window.clearTimeout(id);
  }, [talking, done, t.playing, step.line.length]);

  // Keyboard: ← → to step, space to pause, Esc to leave.
  useEffect(() => {
    if (!t.active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") tour.stop();
      else if (e.key === "ArrowRight") tour.next();
      else if (e.key === "ArrowLeft") tour.prev();
      else if (e.key === " ") {
        e.preventDefault();
        tour.togglePlay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [t.active]);

  const mode = t.phase === "travel" ? "travel" : t.phase === "done" ? "done" : "talk";

  return (
    <>
      <div className="letterbox top" aria-hidden />
      <div className="letterbox bottom" aria-hidden />
      <div className="vignette" aria-hidden />

      {/* Chapter title card while flying between sections */}
      <AnimatePresence>
        {t.active && t.phase === "travel" && (
          <motion.div
            key={t.step}
            className="pointer-events-none fixed inset-0 z-[155] flex flex-col items-center justify-center px-6 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: "blur(16px)", scale: 1.08 }}
            transition={{ duration: 0.6 }}
            aria-hidden
          >
            <motion.span
              initial={{ opacity: 0, letterSpacing: "0.8em" }}
              animate={{ opacity: 1, letterSpacing: "0.4em" }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono text-xs uppercase text-web-cyan"
            >
              {step.chapter}
            </motion.span>
            <span className="mt-3 overflow-hidden">
              <motion.span
                initial={{ y: "110%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="block font-serif text-[clamp(3.5rem,12vw,10rem)] italic leading-none text-paper drop-shadow-[0_4px_40px_rgba(0,0,0,0.8)]"
              >
                {step.title}
              </motion.span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Guide + speech bubble */}
      <AnimatePresence>
        {t.active && (
          <motion.div
            className="fixed inset-x-0 bottom-[7vh] z-[160] flex items-end gap-2 px-3 pb-3 max-[400px]:flex-col max-[400px]:items-start max-[400px]:gap-0 sm:gap-4 sm:px-6"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="pointer-events-none relative z-10 h-[170px] w-[118px] shrink-0 max-[400px]:-mb-5 max-[400px]:h-[140px] max-[400px]:w-[100px] sm:h-[300px] sm:w-[210px]" aria-hidden>
              {!reduced && (
                <Suspense fallback={null}>
                  <AvatarStage mode={mode} gesture={step.gesture} speaking={talking && !done} />
                </Suspense>
              )}
            </div>

            <div
              ref={bubbleRef}
              tabIndex={-1}
              role="dialog"
              aria-label="Guided tour"
              className="glass mb-2 min-w-0 max-w-md flex-1 p-3.5 outline-none max-[400px]:mb-0 max-[400px]:w-full max-[400px]:max-w-none max-[400px]:flex-none max-[400px]:pt-6 sm:mb-8 sm:p-5"
            >
              <span className="absolute -left-2 bottom-8 hidden h-4 w-4 rotate-45 border-b border-l border-white/10 bg-white/[0.06] backdrop-blur-xl sm:block" />
              <div className="flex items-center gap-3">
                <img src={profile.photoUrl} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-web-red/70" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold leading-tight">{profile.first}</p>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-paper/72">
                    {step.chapter} · {String(t.step + 1).padStart(2, "0")}/{String(tourSteps.length).padStart(2, "0")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => tour.stop()}
                  aria-label="Exit tour"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-paper/85 transition-colors hover:border-web-red hover:text-web-red"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="mt-2.5 min-h-[5.5rem] text-[13px] leading-relaxed text-paper/85 sm:mt-3 sm:text-[15px]" aria-live="polite">
                {t.phase === "done" ? (
                  <div>
                    <p>Thanks for flying with me. Where to next?</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={`mailto:${profile.email}`} className="seg flex items-center gap-1.5" onClick={() => tour.stop()}>
                        <Mail size={12} /> Email me
                      </a>
                      <button type="button" className="seg flex items-center gap-1.5" onClick={() => tour.start(0)}>
                        <RotateCcw size={12} /> Replay
                      </button>
                      <button type="button" className="seg" onClick={() => tour.stop()}>
                        Explore freely
                      </button>
                    </div>
                  </div>
                ) : t.phase === "travel" ? (
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-paper/88">
                    Flying to {step.title.toLowerCase()}
                    <span className="inline-block animate-pulse">…</span>
                  </p>
                ) : (
                  <p>
                    {shown}
                    {!done && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-web-cyan" />}
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => tour.prev()}
                  disabled={t.step === 0}
                  aria-label="Previous chapter"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 transition-colors hover:border-web-cyan disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => tour.togglePlay()}
                  aria-label={t.playing ? "Pause tour" : "Play tour"}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-paper text-ink-950"
                >
                  {t.playing ? <Pause size={13} /> : <Play size={13} className="fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={() => tour.next()}
                  aria-label="Next chapter"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 transition-colors hover:border-web-cyan"
                >
                  <ChevronRight size={14} />
                </button>
                <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1">
                  {tourSteps.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Go to ${s.title}`}
                      onClick={() => tour.go(i)}
                      className={`h-1.5 rounded-full transition-all ${
                        i === t.step ? "w-5 bg-web-cyan" : i < t.step ? "w-1.5 bg-paper/60" : "w-1.5 bg-paper/20"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-2 hidden font-mono text-[9px] uppercase tracking-widest text-paper/80 sm:block">
                ← → chapters · space pause · esc exit
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* First-visit nudge */}
      <AnimatePresence>
        {!t.active && !everStarted && <TourNudge />}
      </AnimatePresence>
    </>
  );
}

/** Small floating pill inviting first-time visitors to take the tour. */
function TourNudge() {
  const [show, setShow] = useState(false);
  const [scrolledAway, setScrolledAway] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setShow(true), 4500);
    // Only invite from the hero; once the visitor is reading, get out of the way.
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.8) setScrolledAway(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  if (scrolledAway) return null;
  if (!show) return null;
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      onClick={() => tour.start()}
      className="glass fixed bottom-5 left-5 z-[120] hidden items-center sm:flex gap-3 !rounded-full py-2 pl-2 pr-5 text-left"
    >
      <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-web-red to-web-blue">
        <span className="absolute inset-0 animate-ping rounded-full bg-web-red/40" />
        <Play size={15} className="relative fill-paper text-paper" />
      </span>
      <span>
        <span className="block text-sm font-semibold leading-tight">Take the guided tour</span>
        <span className="block font-mono text-[10px] uppercase tracking-widest text-paper/88">~1 min · 3D</span>
      </span>
    </motion.button>
  );
}
