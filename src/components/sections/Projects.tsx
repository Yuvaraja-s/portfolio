import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { LayoutGroup, motion, useInView } from "framer-motion";
import { ArrowUpRight, Github } from "lucide-react";
import { type Project, type ProjectKind, projects } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import { world } from "../../lib/world";
import CaseStudy from "./CaseStudy";
import ChapterHeader from "../type/ChapterHeader";
import { chapterOfSection } from "../../worlds/city/chapters";

type Filter = "all" | ProjectKind;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All work" },
  { key: "professional", label: "Production" },
  { key: "open-source", label: "On GitHub" },
];

const kindLabel = (p: Project) => (p.kind === "professional" ? "Production" : "Open source");

function Detail({ project }: { project: Project }) {
  return (
    <motion.article
      key={project.key}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="glass flex h-full flex-col p-6 sm:p-8"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-web-champagne">
          <span className="h-2 w-2 rounded-full" style={{ background: project.accent }} />
          {kindLabel(project)}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-mist">{project.period}</span>
      </div>
      <h3 className="mt-5 font-display text-2xl leading-tight text-paper sm:text-[1.75rem]">{project.title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-mist sm:text-base">{project.description}</p>
      <ul className="mt-5 flex flex-wrap gap-2">
        {project.stack.map((tech) => (
          <li key={tech} className="chip">
            {tech}
          </li>
        ))}
      </ul>
      <ul className="mt-6 space-y-2.5">
        {project.points.map((point) => (
          <li key={point} className="flex gap-3 text-sm leading-relaxed text-paper/85">
            <span aria-hidden className="mt-[0.6em] h-px w-3 shrink-0 bg-mist/60" />
            {point}
          </li>
        ))}
      </ul>
      {(project.live || project.repo) && (
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-7">
          {project.live && (
            <a href={project.live} target="_blank" rel="noreferrer" className="btn-ghost !px-4 !py-2">
              Live <ArrowUpRight size={14} />
            </a>
          )}
          {project.repo && (
            <a href={project.repo} target="_blank" rel="noreferrer" className="btn-ghost !px-4 !py-2">
              <Github size={14} /> Code
            </a>
          )}
        </div>
      )}
    </motion.article>
  );
}

/** Every project: filters, a list to pick from and the picked one's details. */
export default function Projects() {
  const [filter, setFilter] = useState<Filter>("all");
  const [index, setIndex] = useState(0);
  const shown = projects.filter((p) => filter === "all" || p.kind === filter);
  const at = Math.min(index, shown.length - 1);
  const current = shown[at];
  const listRef = useRef<HTMLUListElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const inView = useInView(area, { amount: 0.3 });

  // The picked project lights the deep below while Work is on screen.
  useEffect(() => {
    world.sceneAccent = inView && current ? current.accent : null;
    world.project = inView && current ? current.key : null;
  }, [inView, current]);
  useEffect(
    () => () => {
      world.sceneAccent = null;
      world.accent = null;
      world.project = null;
      world.hoverProject = null;
    },
    []
  );

  const focusRow = (i: number) => {
    setIndex(i);
    listRef.current?.querySelectorAll<HTMLElement>("[role=option]")[i]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      focusRow(e.key === "Home" ? 0 : shown.length - 1);
    } else if (step) {
      e.preventDefault();
      focusRow((at + step + shown.length) % shown.length);
    }
  };

  return (
    <section id="projects" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeader chapter={chapterOfSection("projects")} />
      <ChapterHeading
        id="projects"
        title="Selected Work"
        caption="Production systems from my day job, plus everything public on my GitHub."
      />

      <LayoutGroup>
        <div data-tour="project-filters" className="mb-8 flex w-fit flex-wrap gap-2" role="group" aria-label="Filter projects">
          {FILTERS.map((f) => {
            const on = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setFilter(f.key);
                  setIndex(0);
                }}
                className={`seg relative !px-4 !py-2 ${on ? "!text-ink-950" : ""}`}
              >
                {on && (
                  <motion.span
                    layoutId="project-filter"
                    className="absolute inset-0 -z-10 rounded-full bg-web-platinum"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {f.label}{" "}
                <span className={on ? "text-ink-950/60" : "text-mist"}>
                  {f.key === "all" ? projects.length : projects.filter((p) => p.kind === f.key).length}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <div ref={area} className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <ul
          ref={listRef}
          data-tour="project-list"
          role="listbox"
          aria-label="Projects"
          aria-activedescendant={current ? `project-${current.key}` : undefined}
          onKeyDown={onKey}
          onMouseLeave={() => {
            world.accent = null;
            world.hoverProject = null;
          }}
          className="glass divide-y divide-ink-700/80 self-start overflow-hidden"
        >
          {shown.map((p, i) => {
            const on = i === at;
            return (
              <li
                key={p.key}
                id={`project-${p.key}`}
                role="option"
                aria-selected={on}
                tabIndex={on ? 0 : -1}
                onClick={() => setIndex(i)}
                onMouseEnter={() => {
                  world.accent = p.accent;
                  world.hoverProject = p.key;
                }}
                className={`group relative flex min-h-[44px] cursor-pointer items-center gap-4 px-5 py-4 outline-none transition-colors focus-visible:bg-paper/5 ${
                  on ? "bg-paper/[0.06]" : "hover:bg-paper/[0.03]"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute inset-y-3 left-0 w-[2px] rounded-full transition-opacity ${on ? "opacity-100" : "opacity-0"}`}
                  style={{ background: p.accent }}
                />
                <span className="w-6 shrink-0 font-mono text-[11px] text-mist">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm sm:text-base ${on ? "text-paper" : "text-paper/75 group-hover:text-paper"}`}>
                    {p.title}
                  </span>
                  <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-mist">
                    {kindLabel(p)} · {p.period}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>

        <div data-tour="project-detail">{current && <Detail key={current.key} project={current} />}</div>
      </div>

      <CaseStudy />
    </section>
  );
}
