import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Github } from "lucide-react";
import { Project, ProjectKind, projects } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import TiltCard from "../ui/TiltCard";

type Filter = "all" | ProjectKind;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All work" },
  { key: "professional", label: "Production" },
  { key: "open-source", label: "On GitHub" },
];

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const [open, setOpen] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 60, rotateX: 25, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
      exit={{ opacity: 0, scale: 0.92, filter: "blur(8px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay: (index % 2) * 0.1, ease: [0.16, 1, 0.3, 1] }}
      style={{ transformPerspective: 1200 }}
    >
      <TiltCard accent={project.accent} tintWorld className="flex h-full flex-col p-6 sm:p-8" max={6}>
        <div>
          <div className="flex items-center justify-between gap-3">
            <span
              className="rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest"
              style={{ borderColor: `${project.accent}66`, color: project.accent }}
            >
              {project.kind === "professional" ? "Production" : "Open source"}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-widest text-paper/72">{project.period}</span>
          </div>

          <h3 className="mt-5 font-display text-2xl font-semibold leading-tight tracking-tight text-paper sm:text-[1.7rem]">
            {project.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-paper/82">{project.description}</p>
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5">
          {project.stack.map((tech) => (
            <span key={tech} className="chip">
              {tech}
            </span>
          ))}
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <ul className="space-y-2.5 pt-5">
                {project.points.map((point) => (
                  <li key={point} className="flex gap-2.5 text-sm text-paper/88">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: project.accent }} />
                    {point}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="seg flex items-center gap-1.5"
          >
            {open ? "Less" : "Details"}
            <ChevronDown size={12} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {project.live && (
            <a
              href={project.live}
              target="_blank"
              rel="noreferrer"
              className="seg flex items-center gap-1.5 hover:border-web-cyan/60"
            >
              Live <ArrowUpRight size={12} />
            </a>
          )}
          {project.repo && (
            <a
              href={project.repo}
              target="_blank"
              rel="noreferrer"
              className="seg flex items-center gap-1.5 hover:border-web-cyan/60"
            >
              <Github size={12} /> Code
            </a>
          )}
        </div>
      </TiltCard>
    </motion.div>
  );
}

export default function Projects() {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = projects.filter((p) => filter === "all" || p.kind === filter);

  return (
    <section id="projects" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="05"
        kicker="Projects"
        title="Selected"
        accent="work."
        description="Production systems from my day job, plus everything public on my GitHub. Hover a card and the world takes on its colour."
      />

      <LayoutGroup>
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter projects">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className="seg relative !px-4 !py-2"
            >
              {filter === f.key && (
                <motion.span
                  layoutId="project-filter"
                  className="absolute inset-0 -z-10 rounded-full bg-web-red/20"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              {f.label}{" "}
              <span className="text-paper/85">
                {f.key === "all" ? projects.length : projects.filter((p) => p.kind === f.key).length}
              </span>
            </button>
          ))}
        </div>

        <motion.div layout className="grid gap-6 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {shown.map((project, i) => (
              <ProjectCard key={project.key} project={project} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      </LayoutGroup>
    </section>
  );
}
