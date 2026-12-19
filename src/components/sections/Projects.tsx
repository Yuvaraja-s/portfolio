import { lazy, useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { type Project, type ProjectKind, projects } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import ChapterHeader from "../type/ChapterHeader";
import LabSlot from "../lab/shared/LabSlot";
import { world } from "../../lib/world";
import { scrollToY } from "../../hooks/useLenis";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { chapterOfSection } from "../../worlds/city/chapters";
import { focusInProjects, listFocus } from "../../worlds/city/multiverse";
import "./multiverse.css";
import { studioBus } from "../../worlds/studio/bus";
import { useWorldChoice } from "../../lib/experience";
import Island from "../three-d/Island";

const ProjectPanel = lazy(() => import("../three-d/orbit/ProjectPanel"));

// Loaded on demand; the tunnel and the reel wait for the posters (drawn once the fonts are in).
const pieces = () => import("./ProjectPieces");
const ProjectTunnel = lazy(() => pieces().then(async (m) => (await m.ready(), { default: m.ProjectTunnel })));
const ProjectPasses = lazy(() => pieces().then((m) => ({ default: m.ProjectPasses })));
const ProjectReel = lazy(() => pieces().then(async (m) => (await m.ready(), { default: m.ProjectReel })));
const CaseStudy = lazy(() => import("./CaseStudy"));

/** The case files' scroll room (CaseStudy sizes its track the same way), held while they load. */
const CASE_ROOM = `${Math.max(...projects.map((p) => p.points.length)) * 80 + 20}vh`;

type Filter = "all" | ProjectKind;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All work" },
  { key: "professional", label: "Production" },
  { key: "open-source", label: "On GitHub" },
];

/** A pass's height: room for the description, the whole stack, the contributions and the links. */
const SHEET = 480;
const STRIP = 56;
/** The passes' box (the stack's own height plus its padding), so the stand-in takes exactly its room. */
const passesHeight = (n: number) => Math.max((n - 1) * STRIP + SHEET, SHEET + 8 * Math.max(0, n - 2) + SHEET + 8) + 80;

const kindLabel = (p: Project) => (p.kind === "professional" ? "Production" : "Open source");
const no = (i: number) => String(i + 1).padStart(2, "0");

/** The passes as plain disclosures, in the passes' own room: while they load, and for good if they cannot. */
function PlainPasses({ passes, active, onActive }: { passes: Project[]; active: number | null; onActive: (i: number | null) => void }) {
  return (
    <ul className="mv-plain-passes">
      {passes.map((p, i) => (
        <li key={p.key} style={{ ["--accent" as string]: p.accent }}>
          <details open={active === i} onToggle={(e) => (e.currentTarget.open ? onActive(i) : active === i && onActive(null))}>
            <summary>
              <span>{p.title}</span>
              <span className="t-hud">{p.period}</span>
            </summary>
            <p>{p.description}</p>
            <p className="t-hud">{p.stack.join(" · ")}</p>
            <ul>
              {p.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
            {p.live && (
              <a href={p.live} target="_blank" rel="noreferrer">
                Live ↗
              </a>
            )}
            {p.repo && (
              <a href={p.repo} target="_blank" rel="noreferrer">
                Code ↗
              </a>
            )}
          </details>
        </li>
      ))}
    </ul>
  );
}

/** The posters' titles in the reel's room, until (or unless) the reel can draw them. */
function PlainReel() {
  return (
    <ol className="mv-reel-plain">
      {projects.map((p, i) => (
        <li key={p.key}>
          <span className="t-hud">{no(i)}</span> {p.title}
        </li>
      ))}
    </ol>
  );
}

/**
 * Chapter 04, The Multiverse: every project. Through the portal, a corridor
 * of project posters runs behind the heading; then the projects as an
 * editorial list — each row's "View mission" raises its pass — while the
 * camera visits each project's structure in the world behind as the reader
 * moves down the list; then the passes, a reel of the posters, and the
 * case files.
 */
export default function Projects() {
  const [filter, setFilter] = useState<Filter>("all");
  const studio = useWorldChoice() === "studio";
  const [active, setActive] = useState<number | null>(null);
  const shown = projects.filter((p) => filter === "all" || p.kind === filter);
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const passes = useRef<HTMLDivElement>(null);
  const inView = useInView(section);
  const reduced = usePrefersReducedMotion();
  const [reading, setReading] = useState(-1);

  // The opened pass lights its structure (and tints the scene) while the chapter is on screen.
  const opened = active !== null ? shown[active] : undefined;
  useEffect(() => {
    world.sceneAccent = inView && opened ? opened.accent : null;
    world.project = inView && opened ? opened.key : null;
  }, [inView, opened]);
  useEffect(
    () => () => {
      world.sceneAccent = null;
      world.accent = null;
      world.project = null;
      world.hoverProject = null;
      world.projectFocus = 0;
    },
    [],
  );

  // The reader's place in the list steers the camera from structure to structure.
  useEffect(() => {
    const idx = shown.map((p) => projects.indexOf(p));
    let raf = 0;
    const measure = () => {
      raf = 0;
      const rows = Array.from(list.current?.children ?? []).map((el) => el.getBoundingClientRect());
      const f = listFocus(rows, window.innerHeight * 0.5);
      world.projectFocus = focusInProjects(f, idx, projects.length);
      setReading(f < shown.length ? Math.round(f) : -1);
    };
    const queue = () => void (raf ||= requestAnimationFrame(measure));
    measure();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  // A screen picked on the studio's wall raises that project's pass, from the full list.
  const viewRef = useRef<(i: number) => void>(() => {});
  useEffect(
    () =>
      studioBus.onPick((key) => {
        const i = projects.findIndex((p) => p.key === key);
        if (i < 0) return;
        setFilter("all");
        requestAnimationFrame(() => viewRef.current(i));
      }),
    [],
  );

  /** Raise project i's pass, bring the passes into view and put focus on it. */
  const view = (i: number) => {
    setActive(i);
    const el = passes.current;
    if (!el) return;
    const focus = () =>
      requestAnimationFrame(() => el.querySelector<HTMLElement>('[aria-expanded="true"], details[open] > summary')?.focus({ preventScroll: true }));
    const y = el.getBoundingClientRect().top + window.scrollY - 96;
    if (reduced) {
      window.scrollTo({ top: y });
      focus();
    } else scrollToY(y, 1.1, focus);
  };
  viewRef.current = view;

  // The orbit's front card, opened: its details beside the ring, and the same pass raised in the list.
  const [panel, setPanel] = useState<number | null>(null);
  const openOrbit = (i: number) => {
    setFilter("all");
    setActive(i);
    setPanel(i);
  };
  const closePanel = () => {
    setPanel(null);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".orbit-stage")?.focus({ preventScroll: true }));
  };

  return (
    <section ref={section} id="projects" className="multiverse relative">
      <div className="mv-band">
        {/* In the studio the canvas's project wall stands where the tunnel was. */}
        {!studio && (
          <div className="mv-tunnel">
            <LabSlot fallback={<div className="mv-tunnel-plain" />}>
              <ProjectTunnel />
            </LabSlot>
          </div>
        )}
        <div className="mv-band-copy mx-auto max-w-6xl px-5 sm:px-8">
          <ChapterHeader chapter={chapterOfSection("projects")} />
          <ChapterHeading id="projects" title="Selected Work" caption="Production systems from my day job, plus everything public on my GitHub." />
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div data-tour="project-filters" className="mv-filters" role="group" aria-label="Filter projects">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => {
                setFilter(f.key);
                setActive(null);
              }}
            >
              {f.label} <span>{f.key === "all" ? projects.length : projects.filter((p) => p.kind === f.key).length}</span>
            </button>
          ))}
        </div>

        {studio && (
          <div className="orbit-row">
            <Island className="mv-orbit" still={null} load={() => import("../three-d/orbit/OrbitShowcase")} props={{ onOpen: openOrbit }} />
            {panel !== null && (
              <LabSlot>
                <ProjectPanel project={projects[panel]} index={panel} onClose={closePanel} />
              </LabSlot>
            )}
          </div>
        )}

        <ol
          ref={list}
          data-tour="project-list"
          className="mv-list"
          aria-label="Projects"
          onMouseLeave={() => {
            world.accent = null;
            world.hoverProject = null;
          }}
        >
          {shown.map((p, i) => (
            <motion.li
              key={p.key}
              className="mv-row"
              data-reading={reading === i}
              style={{ ["--accent" as string]: p.accent }}
              initial={reduced ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={() => {
                world.accent = p.accent;
                world.hoverProject = p.key;
              }}
            >
              <span className="mv-no t-chapter" aria-hidden>
                {no(projects.indexOf(p))}
              </span>
              <div className="mv-body">
                <h3 className="mv-title">{p.title}</h3>
                <p className="mv-meta t-hud">
                  <span>{p.period}</span>
                  <span>{kindLabel(p)}</span>
                  <span>{p.stack.slice(0, 4).join(" · ")}</span>
                </p>
              </div>
              <button type="button" className="mv-view" aria-controls="mission-passes" onClick={() => view(i)}>
                <span>View mission</span>
                <span className="sr-only">: {p.title}</span>
                <span className="mv-view-arrow" aria-hidden>
                  →
                </span>
              </button>
            </motion.li>
          ))}
        </ol>

        <div ref={passes} id="mission-passes" data-tour="project-detail" className="mv-wallet" aria-label="Project passes" role="region" style={{ minHeight: passesHeight(shown.length) }}>
          <LabSlot fallback={<PlainPasses passes={shown} active={active} onActive={setActive} />}>
            <ProjectPasses key={filter} passes={shown} active={active} onActive={setActive} sheet={SHEET} />
          </LabSlot>
        </div>

        {/* The reel repeats every project the studio's wall already shows. */}
        {!studio && (
          <div className="mv-reel">
            <LabSlot fallback={<PlainReel />}>
              <ProjectReel />
            </LabSlot>
          </div>
        )}
      </div>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <LabSlot fallback={<div className="mt-28" style={{ height: reduced ? "auto" : CASE_ROOM }} />}>
          <CaseStudy />
        </LabSlot>
      </div>
    </section>
  );
}
