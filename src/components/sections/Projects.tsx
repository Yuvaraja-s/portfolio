import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  MotionValue,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Github } from "lucide-react";
import { Project, ProjectKind, projects } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import TiltCard from "../ui/TiltCard";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { useLockedDrag, useVelocity } from "../../hooks/useLockedDrag";
import { useTour } from "../../lib/tour";
import { world } from "../../lib/world";
import CaseStudy from "./CaseStudy";
import RepoConstellation from "./RepoConstellation";

/** How long each record stands before the crate moves on by itself. */
const AUTO_MS = 6500;

type Filter = "all" | ProjectKind;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All work" },
  { key: "professional", label: "Production" },
  { key: "open-source", label: "On GitHub" },
];

/** Sleeve art colours, keyed by the project's place in the full list so a
 *  record keeps its colour whichever filter is on. */
const SLEEVES: [string, string][] = [
  ["#e0213f", "#d9dee6"],
  ["#1a1d23", "#e0213f"],
  ["#d9dee6", "#1a1d23"],
  ["#7a1023", "#e0213f"],
  ["#e0213f", "#7a1023"],
  ["#1a1d23", "#d9dee6"],
  ["#d9dee6", "#e0213f"],
  ["#7a1023", "#d9dee6"],
]
const sleeveOf = (p: Project) => SLEEVES[projects.indexOf(p) % SLEEVES.length];
/** Black type on the light primaries, white on red. */
const inkOn = (c: string) => (c === "#d9dee6" || c === "#f2f4f7" ? "#0b0c0f" : "#ffffff");

/** Sleeves stand this far apart in the crate (px). */
const GAP = 42;
/** Drag distance (px) that moves one sleeve. */
const PX_PER_SLEEVE = 80;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Where a sleeve sits for a given distance `d` from the front of the crate:
 * d < 0 passed (tipped toward you), d = 0 standing up, d > 0 still waiting,
 * leaning back. Continuous, so the spring can sweep through it.
 */
function sleeveTransform(d: number) {
  if (d >= 0) {
    const lean = Math.min(d, 1) * 10 + Math.max(0, d - 1) * 0.6;
    const lift = (1 - Math.min(d, 1)) * -14;
    return `translate3d(0, ${lift}px, ${-d * GAP}px) rotateX(${lean}deg)`;
  }
  const t = Math.min(-d, 1);
  const extra = Math.max(0, -d - 1);
  const tip = Math.min(78, t * 66 + extra * 2.5);
  return `translate3d(0, 0, ${t * 22 + extra * 7}px) rotateX(${-tip}deg)`;
}

function Sleeve({
  project,
  i,
  pos,
  active,
  spin,
}: {
  project: Project;
  i: number;
  pos: MotionValue<number>;
  active: boolean;
  spin: boolean;
}) {
  const [c1, c2] = sleeveOf(project);
  const n = projects.indexOf(project) + 1;
  const transform = useTransform(pos, (p) => sleeveTransform(i - p));
  const opacity = useTransform(pos, (p) => {
    const d = i - p;
    return d < -6 ? Math.max(0, 1 - (-d - 6)) : d > 8 ? Math.max(0, 1 - (d - 8)) : 1;
  });
  // The record slides up out of the sleeve as it stands up.
  const out = useTransform(pos, (p) => clamp(1 - Math.abs(i - p) * 1.6, 0, 1));
  const discY = useTransform(out, (o) => `${-o * 50}%`);
  const discX = useTransform(out, (o) => `${o * 6}%`);
  const pattern = n % 3;

  return (
    <motion.div
      data-i={i}
      style={{ transform, opacity, zIndex: 100 - i }}
      className="pointer-events-auto absolute inset-0 origin-bottom cursor-pointer [transform-style:preserve-3d]"
    >
      {/* the record, behind the sleeve's face */}
      <motion.div
        aria-hidden
        style={{ y: discY, x: discX, translateZ: -3 }}
        className="pointer-events-none absolute inset-[4%]"
      >
        <div
          className="h-full w-full rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.6)]"
          style={{
            background:
              "radial-gradient(circle, transparent 0 18%, rgba(255,255,255,0.05) 18.5%, transparent 19%), repeating-radial-gradient(circle, #111 0 2px, #1d1d20 2px 3px), #111",
            animation: spin ? "record-spin 3.2s linear infinite" : undefined,
            animationPlayState: active ? "running" : "paused",
          }}
        >
          <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_30deg,transparent_0_10%,rgba(255,255,255,0.14)_14%,transparent_20%,transparent_55%,rgba(255,255,255,0.1)_60%,transparent_66%)]" />
          <div
            className="absolute inset-[33%] flex items-center justify-center rounded-full text-center font-mono text-[8px] font-bold uppercase tracking-widest text-ink-950 sm:text-[9px]"
            style={{ background: `radial-gradient(circle, #0b0c0f 0 6%, ${c2} 7% 100%)`, color: inkOn(c2) }}
          >
            <span className="mt-[38%] block px-2 leading-tight">{project.key}</span>
          </div>
        </div>
      </motion.div>

      {/* top edge, so waiting sleeves show a spine */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[7px] origin-top [transform:rotateX(-90deg)]"
        style={{ background: c1, filter: "brightness(0.7)" }}
      />

      {/* the sleeve face */}
      <div
        className="absolute inset-0 overflow-hidden rounded-[6px] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.75)] ring-1 ring-black/30"
        style={{ background: c1, color: inkOn(c1) }}
      >
        {pattern === 0 && (
          <div
            aria-hidden
            className="absolute -right-[30%] -top-[30%] h-[110%] w-[110%] rounded-full opacity-90"
            style={{ background: `repeating-radial-gradient(circle, transparent 0 14px, ${c2} 14px 26px)` }}
          />
        )}
        {pattern === 1 && (
          <div
            aria-hidden
            className="absolute -bottom-[10%] right-0 h-[60%] w-[45%] opacity-100"
            style={{ background: `repeating-linear-gradient(-45deg, ${c2} 0 10px, transparent 10px 20px)` }}
          />
        )}
        {pattern === 2 && (
          <div
            aria-hidden
            className="absolute bottom-[18%] right-[8%] h-[38%] w-[38%] rounded-full"
            style={{ background: c2 }}
          />
        )}
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(155deg,rgba(255,255,255,0.18),transparent_30%)]" />

        <div className="relative flex h-full flex-col justify-between p-4 sm:p-5">
          <div className="flex items-start justify-between">
            <span className="font-hero text-5xl font-black leading-none tracking-tight sm:text-6xl">
              {String(n).padStart(2, "0")}
            </span>
            <span className="flex h-12 w-12 rotate-12 items-center justify-center rounded-full bg-ink-950 text-center font-mono text-[8px] font-bold uppercase leading-tight tracking-widest sm:h-14 sm:w-14" style={{ color: c1 === "#f2f4f7" ? c2 : c1 }}>
              {project.kind === "professional" ? "Prod\nbuild" : "Open\nsource"}
            </span>
          </div>
          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.25em] opacity-70">{project.period}</p>
            <p className="mt-1 font-display text-lg font-bold leading-[1.05] sm:text-xl">{project.title}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function Crate({ items, index, setIndex }: { items: Project[]; index: number; setIndex: (i: number) => void }) {
  const reducedMotion = usePrefersReducedMotion();
  const target = useMotionValue(index);
  const pos = useSpring(target, { stiffness: 170, damping: 24, mass: 0.9 });
  const stage = useRef<HTMLDivElement>(null);
  const last = items.length - 1;

  useEffect(() => {
    target.set(index);
  }, [index, target]);

  // Sideways wheel / trackpad swipe flicks through the crate.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let acc = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      acc += e.deltaX;
      if (Math.abs(acc) > 60) {
        setIndex(clamp(Math.round(target.get()) + Math.sign(acc), 0, last));
        acc = 0;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [last, setIndex, target]);

  const startPos = useRef(0);
  const vel = useVelocity();
  const { wasDrag } = useLockedDrag(stage, "x", {
    start: (x, _y, t) => {
      startPos.current = target.get();
      vel.reset(0, t);
    },
    move: (dx, _dy, t) => {
      vel.push(dx, t);
      target.set(clamp(startPos.current - dx / PX_PER_SLEEVE, -0.35, last + 0.35));
    },
    end: (dx, _dy, t) => {
      // Speed over the last moments of the drag, so a quick flick throws the
      // crate on by a few sleeves.
      const v = vel.get(dx, t);
      let next = target.get() - (v * 220) / PX_PER_SLEEVE;
      // A short flick still moves at least one sleeve in its direction.
      if (Math.abs(v) > 0.3 && Math.round(next) === Math.round(startPos.current)) next = startPos.current - Math.sign(v);
      const to = clamp(Math.round(next), 0, last);
      target.set(to);
      setIndex(to);
    },
    cancel: () => target.set(Math.round(target.get())),
  });

  return (
    <div
      ref={stage}
      tabIndex={0}
      role="listbox"
      aria-label="Project crate: drag or use the arrow keys to flick through"
      aria-activedescendant={`sleeve-${index}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") setIndex(clamp(index + 1, 0, last));
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") setIndex(clamp(index - 1, 0, last));
        if (["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) e.preventDefault();
      }}
      onClick={(e) => {
        if (wasDrag()) return;
        const hit = (e.target as HTMLElement).closest("[data-i]") as HTMLElement | null;
        if (hit) setIndex(Number(hit.dataset.i));
      }}
      data-cursor="Flick"
      className="relative h-[460px] select-none outline-none [perspective-origin:50%_-20%] [perspective:1100px] focus-visible:ring-1 focus-visible:ring-web-champagne/40 sm:h-[560px]"
    >
      {/* coloured light pooling from the standing sleeve */}
      <AnimatePresence>
        <motion.div
          key={items[index]?.key}
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.55 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none absolute inset-x-[5%] bottom-[4%] top-[18%] rounded-full blur-3xl"
          style={{ background: `radial-gradient(ellipse at 50% 60%, ${sleeveOf(items[index] ?? items[0])[0]}66, transparent 65%)` }}
        />
      </AnimatePresence>

      <div className="absolute bottom-[26%] left-1/2 aspect-square w-[220px] -translate-x-1/2 [transform-style:preserve-3d] sm:w-[300px]">
        {/* the crate: a low box around the sleeves, its front lip in front of the pile */}
        <div
          aria-hidden
          className="absolute -inset-x-6 bottom-0 h-[760px] origin-bottom"
          style={{
            transform: "translateZ(300px) rotateX(90deg)",
            background: "linear-gradient(0deg, rgba(28,28,31,0.95), rgba(20,20,22,0.6) 70%, transparent)",
          }}
        />
        {["-24px", "calc(100% + 24px)"].map((left) => (
          <div
            key={left}
            aria-hidden
            className="absolute bottom-0 h-[56px] w-[760px] origin-bottom-left border-t border-web-gold/40"
            style={{
              left,
              transform: "translateZ(300px) rotateY(90deg)",
              background: "linear-gradient(90deg, rgba(42,42,46,0.95), rgba(20,20,22,0.2))",
            }}
          />
        ))}
        <div
          aria-hidden
          className="absolute -inset-x-6 bottom-0 flex h-[56px] items-center justify-center rounded-b-md border-t border-web-gold/50 font-mono text-[9px] uppercase tracking-[0.5em] text-web-champagne/70"
          style={{ transform: "translateZ(300px)", background: "linear-gradient(180deg, #2a2a2e, #141416)" }}
        >
          YS · records
        </div>

        {items.map((p, i) => (
          <div key={p.key} id={`sleeve-${i}`} role="option" aria-selected={i === index} aria-label={p.title} className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]">
            <Sleeve project={p} i={i} pos={pos} active={i === index} spin={!reducedMotion} />
          </div>
        ))}
      </div>

      {/* controls */}
      <div className="absolute right-0 top-6 flex items-center gap-3 sm:top-0">
        <button
          type="button"
          aria-label="Previous project"
          onClick={() => setIndex(clamp(index - 1, 0, last))}
          disabled={index === 0}
          className="seg !p-2 disabled:opacity-30"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="min-w-[5.5rem] text-center font-mono text-xs uppercase tracking-[0.3em] text-mist">
          <span className="text-paper">{String(index + 1).padStart(2, "0")}</span> / {String(items.length).padStart(2, "0")}
        </span>
        <button
          type="button"
          aria-label="Next project"
          data-tour="project-next"
          onClick={() => setIndex(clamp(index + 1, 0, last))}
          disabled={index === last}
          className="seg !p-2 disabled:opacity-30"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <p className="pointer-events-none absolute left-0 top-0 max-w-[50%] font-mono text-[10px] leading-relaxed uppercase tracking-[0.3em] text-mist">
        <span className="text-web-champagne">✦</span> Drag to flick through the crate
      </p>
    </div>
  );
}

function Detail({ project }: { project: Project }) {
  const [c1, c2] = sleeveOf(project);
  const accent = c1 === "#f2f4f7" ? c2 : c1;
  return (
    <motion.div
      key={project.key}
      initial={{ opacity: 0, rotateY: -25, x: 40 }}
      animate={{ opacity: 1, rotateY: 0, x: 0 }}
      exit={{ opacity: 0, rotateY: 25, x: -40 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="[perspective:1400px]"
    >
      <TiltCard accent={accent} tintWorld holo className="flex flex-col p-6 sm:p-8" max={6} magnet={6}>
        <div className="flex items-center justify-between gap-3">
          <span
            className="rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest"
            style={{ background: c1, color: inkOn(c1), boxShadow: `3px 3px 0 ${c2}` }}
          >
            {project.kind === "professional" ? "Production" : "Open source"}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-widest text-mist">{project.period}</span>
        </div>
        <h3 className="mt-5 font-display text-2xl font-semibold leading-tight tracking-[0.02em] text-paper sm:text-[1.7rem]">
          {project.title}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-mist">{project.description}</p>
        <div className="mt-5 flex flex-wrap gap-1.5">
          {project.stack.map((tech) => (
            <span key={tech} className="chip">
              {tech}
            </span>
          ))}
        </div>
        <ul className="space-y-2.5 pt-5">
          {project.points.map((point) => (
            <li key={point} className="flex gap-2.5 text-sm text-mist">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: accent }} />
              {point}
            </li>
          ))}
        </ul>
        {(project.live || project.repo) && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {project.live && (
              <a href={project.live} target="_blank" rel="noreferrer" className="seg flex items-center gap-1.5 hover:border-web-champagne/60">
                Live <ArrowUpRight size={12} />
              </a>
            )}
            {project.repo && (
              <a href={project.repo} target="_blank" rel="noreferrer" className="seg flex items-center gap-1.5 hover:border-web-champagne/60">
                <Github size={12} /> Code
              </a>
            )}
          </div>
        )}
      </TiltCard>
    </motion.div>
  );
}

export default function Projects() {
  const [filter, setFilter] = useState<Filter>("all");
  const [index, setIndex] = useState(0);
  const shown = projects.filter((p) => filter === "all" || p.kind === filter);
  const current = shown[Math.min(index, shown.length - 1)];

  // Auto-play: the crate moves on every few seconds while it's on screen,
  // holds while the pointer rests on it, and restarts its timer whenever the
  // visitor picks a record themselves. The tour drives it by hand instead.
  const reduced = usePrefersReducedMotion();
  const { active: touring } = useTour();
  const crateArea = useRef<HTMLDivElement>(null);
  const inView = useInView(crateArea, { amount: 0.4 });
  const [hold, setHold] = useState(false);
  const progress = useMotionValue(0);
  const pick = (i: number) => {
    progress.set(0);
    setIndex(i);
  };
  const playing = inView && !hold && !touring && !reduced && shown.length > 1;
  useAnimationFrame((_, dt) => {
    if (!playing) return;
    const p = progress.get() + Math.min(dt, 100) / AUTO_MS;
    if (p < 1) return progress.set(p);
    progress.set(0);
    setIndex((i) => (Math.min(i, shown.length - 1) + 1) % shown.length);
  });

  // While Work is on screen, the standing record tints the whole night.
  useEffect(() => {
    world.sceneAccent = inView && current ? current.accent : null;
  }, [inView, current]);
  useEffect(() => () => void (world.sceneAccent = null), []);

  return (
    <section id="projects" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="05"
        kicker="Projects"
        title="Selected"
        accent="work."
        description="Production systems from my day job, plus everything public on my GitHub, filed like records in a crate. Flick through and pull one out."
      />

      <LayoutGroup>
        <div data-tour="project-filters" className="mb-8 flex w-fit flex-wrap gap-2" role="group" aria-label="Filter projects">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => {
                setFilter(f.key);
                pick(0);
              }}
              className="seg relative !px-4 !py-2"
            >
              {filter === f.key && (
                <motion.span
                  layoutId="project-filter"
                  className="absolute inset-0 -z-10 rounded-full bg-web-platinum"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              {f.label}{" "}
              <span className="text-mist">
                {f.key === "all" ? projects.length : projects.filter((p) => p.kind === f.key).length}
              </span>
            </button>
          ))}
        </div>
      </LayoutGroup>

      <div
        ref={crateArea}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHold(false)}
        onFocus={() => setHold(true)}
        onBlur={() => setHold(false)}
        className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]"
      >
        <div data-tour="project-crate" className="relative pb-28 lg:pb-10">
          <Crate key={filter} items={shown} index={Math.min(index, shown.length - 1)} setIndex={pick} />
          <div className="absolute inset-x-0 bottom-16 flex items-center gap-3 lg:bottom-0" aria-hidden>
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-mist">{playing ? "Auto" : "Held"}</span>
            <span className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-ink-700">
              <motion.span
                className="absolute inset-0 origin-left rounded-full bg-web-gold"
                style={{ scaleX: progress }}
              />
            </span>
          </div>
        </div>
        <div data-tour="project-detail">
          <AnimatePresence mode="wait">{current && <Detail key={current.key} project={current} />}</AnimatePresence>
        </div>
      </div>

      <CaseStudy />
      <RepoConstellation />
    </section>
  );
}
