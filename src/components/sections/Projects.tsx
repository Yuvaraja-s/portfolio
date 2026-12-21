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

// Loaded on demand; the tunnel and the reel wait for the posters (drawn once the fonts are in).
const pieces = () => import("./ProjectPieces");
const ProjectTunnel = lazy(() => pieces().then(async (m) => (await m.ready(), { default: m.ProjectTunnel })));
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

const kindLabel = (p: Project) => (p.kind === "professional" ? "Production" : "Open source");
const no = (i: number) => String(i + 1).padStart(2, "0");

/** Every project as a plain disclosure: the case files' stand-in while they load, and for good if they cannot. */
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
 * editorial list — each row's "View project" raises its pass — while the
 * camera visits each project's structure in the world behind as the reader
 * moves down the list; then (outside the studio) a reel of the posters, and
 * the case files, which "View project" opens.
 */
export default function Projects() {
  const [filter, setFilter] = useState<Filter>("all");
  const studio = useWorldChoice() === "studio";
  // The project the case files show; `chosen` once the reader picked one (it tints the scene).
  const [caseKey, setCaseKey] = useState(projects[0].key);
  const [chosen, setChosen] = useState(false);
  const shown = projects.filter((p) => filter === "all" || p.kind === filter);
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const cases = useRef<HTMLDivElement>(null);
  const inView = useInView(section);
  const reduced = usePrefersReducedMotion();
  const [reading, setReading] = useState(-1);

  // The picked project lights its structure (and tints the scene) while the chapter is on screen.
  const opened = chosen ? projects.find((p) => p.key === caseKey) : undefined;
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

  // A screen picked on the studio's wall opens that project's case file.
  const viewRef = useRef<(key: string) => void>(() => {});
  useEffect(
    () =>
      studioBus.onPick((key) => {
        const i = projects.findIndex((p) => p.key === key);
        if (i < 0) return;
        requestAnimationFrame(() => viewRef.current(projects[i].key));
      }),
    [],
  );

  /** Open a project's case file and bring it into view, focus on its picker button. */
  const view = (key: string) => {
    setCaseKey(key);
    setChosen(true);
    const el = cases.current;
    if (!el) return;
    const focus = () => requestAnimationFrame(() => el.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }));
    const y = el.getBoundingClientRect().top + window.scrollY;
    if (reduced) {
      window.scrollTo({ top: y });
      focus();
    } else scrollToY(y, 1.1, focus);
  };
  viewRef.current = view;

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
              }}
            >
              {f.label} <span>{f.key === "all" ? projects.length : projects.filter((p) => p.kind === f.key).length}</span>
            </button>
          ))}
        </div>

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
              <button type="button" className="mv-view" aria-controls="case-files" onClick={() => view(p.key)}>
                <span>View project</span>
                <span className="sr-only">: {p.title}</span>
                <span className="mv-view-arrow" aria-hidden>
                  →
                </span>
              </button>
            </motion.li>
          ))}
        </ol>

        {/* The reel repeats every project the studio's wall already shows. */}
        {!studio && (
          <div className="mv-reel">
            <LabSlot fallback={<PlainReel />}>
              <ProjectReel />
            </LabSlot>
          </div>
        )}
      </div>

      <div ref={cases} id="case-files" data-tour="project-detail" className="mx-auto max-w-6xl px-5 sm:px-8" role="region" aria-label="Case files">
        <LabSlot
          fallback={
            <div className="mt-28" style={{ minHeight: reduced ? undefined : CASE_ROOM }}>
              <PlainPasses passes={projects} active={projects.findIndex((p) => p.key === caseKey)} onActive={(i) => i !== null && setCaseKey(projects[i].key)} />
            </div>
          }
        >
          <CaseStudy projectKey={caseKey} onPick={(k) => { setCaseKey(k); setChosen(true); }} />
        </LabSlot>
      </div>
    </section>
  );
}
