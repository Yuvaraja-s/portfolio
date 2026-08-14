import { motion, Variants } from "framer-motion";
import { projects } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import TiltCard from "../ui/TiltCard";

const listVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, rotateX: -45, x: -10 },
  visible: {
    opacity: 1,
    rotateX: 0,
    x: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const chipVariants: Variants = {
  hidden: { opacity: 0, rotateX: -90, scale: 0.85 },
  visible: { opacity: 1, rotateX: 0, scale: 1, transition: { duration: 0.35, ease: "easeOut" } },
};

export default function Projects() {
  return (
    <section id="projects" className="relative mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <SectionHeading
        issue="05"
        title="Featured Builds"
        description="Systems built to hold up under real traffic, real users, real stakes."
      />

      <div className="grid gap-8 md:grid-cols-2">
        {projects.map((project, i) => (
          <motion.div
            key={project.title}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={{
              hidden: { opacity: 0, y: 30 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.6, delay: i * 0.1 } },
            }}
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
              <motion.ul variants={listVariants} className="mt-4 space-y-2">
                {project.points.map((point) => (
                  <motion.li
                    key={point}
                    variants={itemVariants}
                    style={{ transformPerspective: 500 }}
                    className="flex gap-2.5 text-sm text-paper/70"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-web-blue" />
                    {point}
                  </motion.li>
                ))}
              </motion.ul>
              <motion.div
                variants={listVariants}
                className="mt-auto flex flex-wrap justify-center gap-2 pt-6"
              >
                {project.stack.map((tech) => (
                  <motion.span
                    key={tech}
                    variants={chipVariants}
                    whileHover={{ scale: 1.08, y: -2, rotateX: -8 }}
                    style={{ transformPerspective: 400 }}
                    className="chip"
                  >
                    {tech}
                  </motion.span>
                ))}
              </motion.div>
            </TiltCard>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
