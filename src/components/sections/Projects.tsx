import { motion } from "framer-motion";
import { projects } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import TiltCard from "../ui/TiltCard";

export default function Projects() {
  return (
    <section id="projects" className="relative mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <SectionHeading
        issue="04"
        title="Featured Builds"
        description="Systems built to hold up under real traffic, real users, real stakes."
      />

      <div className="grid gap-8 md:grid-cols-2">
        {projects.map((project, i) => (
          <motion.div
            key={project.title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: i * 0.1 }}
            style={{ perspective: 1000 }}
          >
            <TiltCard className="flex h-full flex-col p-7">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-2xl text-paper">{project.title}</h3>
                <span className="shrink-0 font-mono text-[11px] uppercase tracking-widest text-web-cyan">
                  {project.period}
                </span>
              </div>
              <p className="mt-3 text-sm text-paper/70">{project.description}</p>
              <ul className="mt-4 space-y-2">
                {project.points.map((point) => (
                  <li key={point} className="flex gap-2.5 text-sm text-paper/70">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-web-blue" />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                {project.stack.map((tech) => (
                  <span key={tech} className="chip">
                    {tech}
                  </span>
                ))}
              </div>
            </TiltCard>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
