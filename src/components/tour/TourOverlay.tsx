import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Mail, MessageSquareOff, MessageSquareText, Pause, Play, RotateCcw, X } from "lucide-react";
import { profile } from "../../data/resume";
import { chapters, firstStopOf, stops, tour, useTour } from "../../lib/tour";
import { getLenis, scrollToY } from "../../hooks/useLenis";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { audio, useAudio } from "../../lib/audio";

// Only needed while a tour runs; kept out of the first download.
const TourRig = lazy(() => import("./TourRig"));

/**
 * Scroll offset that frames an element with room for its callout. Uses layout
 * offsets rather than getBoundingClientRect, so reveal animations still in
 * progress (cards that start 80px low) and the warp scale don't skew it.
 */
function scrollTargetFor(el: HTMLElement): number {
  const vh = window.innerHeight;
  let top = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
  const height = el.offsetHeight;
  const max = document.documentElement.scrollHeight - vh;
  let y: number;
  if (window.innerWidth < 640) y = top - vh * 0.14; // mobile: element up top, callout below it
  else if (height < vh * 0.62) y = top + height / 2 - vh * 0.47;
  else y = top - vh * 0.12;
  return Math.min(Math.max(0, y), Math.max(0, max));
}

/**
 * The guided tour: flies through the page from element to element. Between
 * chapters the page warps back while the 3D camera travels; at each stop a
 * guide orb lands on the element, touches it (tilting, flipping or pressing
 * it) and a callout explains what it is.
 */
export default function TourOverlay() {
  const t = useTour();
  const { voice } = useAudio();
  const reduced = usePrefersReducedMotion();
  const stop = stops[t.step];
  const [everStarted, setEverStarted] = useState(false);
  const [warpChapter, setWarpChapter] = useState<number | null>(null);
  const lastChapter = useRef(-1);
  const hudRef = useRef<HTMLDivElement>(null);

  // Cinematic chrome + scroll lock while touring.
  useEffect(() => {
    document.documentElement.classList.toggle("touring", t.active);
    const lenis = getLenis();
    if (t.active) {
      setEverStarted(true);
      lenis?.stop();
      hudRef.current?.focus({ preventScroll: true });
    } else {
      lenis?.start();
      lastChapter.current = -1;
      setWarpChapter(null);
    }
  }, [t.active]);

  useEffect(() => {
    document.documentElement.classList.toggle("tour-warp", warpChapter !== null && !reduced);
  }, [warpChapter, reduced]);

  // Lets CSS lift a stop's element above the cinematic chrome (e.g. something in the navbar).
  useEffect(() => {
    const root = document.documentElement;
    if (t.active) root.dataset.tourTarget = stop.target;
    else delete root.dataset.tourTarget;
  }, [t.active, stop.target]);

  // Director: fly to the current stop, then hand over to the rig.
  useEffect(() => {
    if (!t.active || t.phase !== "travel") return;
    const startedFor = t.step;
    const target = stops[t.step];
    const pointAt = document.querySelector<HTMLElement>(`[data-tour="${target.target}"]`);
    const el = target.scrollTo ? document.querySelector<HTMLElement>(`[data-tour="${target.scrollTo}"]`) : pointAt;
    if (!el || !pointAt || pointAt.getClientRects().length === 0) {
      // Missing or hidden element (e.g. not shown at this screen size): skip the stop.
      const id = window.setTimeout(() => tour.next(), 50);
      return () => window.clearTimeout(id);
    }

    const newChapter = lastChapter.current !== target.chapterIndex;
    lastChapter.current = target.chapterIndex;
    setWarpChapter(newChapter ? target.chapterIndex : null);
    if (newChapter) audio.whoosh();

    const y = scrollTargetFor(el);
    const distance = Math.abs(window.scrollY - y);
    const duration = reduced
      ? 0
      : newChapter
        ? Math.min(3.2, 1.4 + distance / 2200)
        : Math.min(1.4, 0.5 + distance / 1500);
    scrollToY(y, duration);

    const hold = Math.max(duration * 1000, newChapter && !reduced ? 1500 : 0) + 120;
    const id = window.setTimeout(() => {
      const now = tour.get();
      if (now.active && now.step === startedFor && now.phase === "travel") {
        setWarpChapter(null);
        tour.arrived();
      }
    }, hold);
    return () => window.clearTimeout(id);
  }, [t.active, t.step, t.phase, reduced]);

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

  const chapter = chapters[stop.chapterIndex];

  return (
    <>
      <div className="letterbox top" aria-hidden />
      <div className="letterbox bottom" aria-hidden />
      <div className="tour-warp-lines" aria-hidden />

      {t.active && (
        <Suspense fallback={null}>
          <TourRig stop={stop} step={t.step} phase={t.phase} playing={t.playing} reduced={reduced} />
        </Suspense>
      )}

      {/* Chapter title card while warping between chapters */}
      <AnimatePresence>
        {t.active && warpChapter !== null && (
          <motion.div
            key={warpChapter}
            className="pointer-events-none fixed inset-0 z-[155] flex flex-col items-center justify-center px-6 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: "blur(16px)", scale: 1.15 }}
            transition={{ duration: 0.6 }}
            aria-hidden
          >
            <motion.span
              initial={{ opacity: 0, letterSpacing: "0.8em" }}
              animate={{ opacity: 1, letterSpacing: "0.4em" }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono text-xs uppercase text-web-champagne"
            >
              {chapters[warpChapter].chapter}
            </motion.span>
            <span className="mt-3 overflow-hidden">
              <motion.span
                initial={{ y: "110%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="block font-display text-[clamp(3.5rem,14vw,10rem)] leading-none text-paper drop-shadow-[0_4px_40px_rgba(0,0,0,0.8)]"
              >
                {chapters[warpChapter].title}
              </motion.span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Finale */}
      <AnimatePresence>
        {t.active && t.phase === "done" && (
          <motion.div
            className="fixed inset-0 z-[158] flex items-center justify-center px-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20, filter: "blur(10px)" }}
              animate={{ scale: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="glass max-w-md p-7 text-center"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-web-champagne">Tour complete</p>
              <p className="mt-3 font-display text-3xl font-semibold leading-tight text-paper">Thanks for diving with me.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Flight HUD, docked in the bottom letterbox bar */}
      <AnimatePresence>
        {t.active && (
          <motion.div
            ref={hudRef}
            tabIndex={-1}
            role="toolbar"
            aria-label="Guided tour controls"
            className="fixed inset-x-0 bottom-[max(6px,calc(3.5vh-20px))] z-[165] flex justify-center px-3 outline-none"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-ink-950/80 py-1 pl-4 pr-1 backdrop-blur-xl">
              <span className="hidden max-w-[14rem] truncate font-mono text-[10px] uppercase tracking-[0.2em] text-mist md:block">
                {chapter.chapter} · <span className="text-paper">{chapter.title}</span>
              </span>
              <div className="flex items-center gap-1 md:ml-2" role="group" aria-label="Chapters">
                {chapters.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Go to ${c.title}`}
                    aria-current={i === stop.chapterIndex ? "step" : undefined}
                    onClick={() => tour.go(firstStopOf(i))}
                    className="group flex h-6 items-center"
                  >
                    <span
                      className={`block h-1 rounded-full transition-all duration-500 ${
                        i === stop.chapterIndex
                          ? "w-6 bg-web-champagne"
                          : i < stop.chapterIndex
                            ? "w-2 bg-paper/60 group-hover:bg-paper"
                            : "w-2 bg-paper/20 group-hover:bg-paper/50"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="mx-1 h-4 w-px bg-white/10" />
              <button
                type="button"
                onClick={() => tour.prev()}
                disabled={t.step === 0}
                aria-label="Previous stop"
                className="flex h-8 w-8 items-center justify-center rounded-full text-mist transition-colors hover:text-web-champagne disabled:opacity-30"
              >
                <ChevronLeft size={15} />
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
                aria-label="Next stop"
                className="flex h-8 w-8 items-center justify-center rounded-full text-mist transition-colors hover:text-web-champagne"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => audio.setVoice(!voice)}
                aria-pressed={voice}
                aria-label={voice ? "Mute narration" : "Turn narration on"}
                title={voice ? "Narration on" : "Narration off"}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:text-web-champagne ${voice ? "text-web-champagne" : "text-mist/70"}`}
              >
                {voice ? <MessageSquareText size={15} /> : <MessageSquareOff size={15} />}
              </button>
              <button
                type="button"
                onClick={() => tour.stop()}
                aria-label="Exit tour"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-mist transition-colors hover:border-web-gold hover:text-web-gold"
              >
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* First-visit nudge */}
      <AnimatePresence>{!t.active && !everStarted && <TourNudge />}</AnimatePresence>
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
      className="glass fixed bottom-5 left-5 z-[120] hidden items-center gap-3 !rounded-full py-2 pl-2 pr-5 text-left sm:flex"
    >
      <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-web-champagne">
        <span className="absolute inset-0 animate-ping rounded-full bg-web-gold/40" />
        <Play size={15} className="relative fill-ink-950 text-ink-950" />
      </span>
      <span>
        <span className="block text-sm font-semibold leading-tight">Take the guided tour</span>
        <span className="block font-mono text-[10px] uppercase tracking-widest text-mist">Fly through · 3D</span>
      </span>
    </motion.button>
  );
}
