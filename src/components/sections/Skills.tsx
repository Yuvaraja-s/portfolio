import { motion, Variants } from "framer-motion";
import { skillCategories } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";

const cardVariants: Variants = {
  hidden: { opacity: 0, rotateY: -75 },
  visible: (i: number) => ({
    opacity: 1,
    rotateY: 0,
    transition: { duration: 0.7, delay: (i % 3) * 0.1, ease: [0.16, 1, 0.3, 1] },
  }),
};

const chipContainerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.045, delayChildren: 0.3 } },
};

const chipVariants: Variants = {
  hidden: { opacity: 0, rotateX: -90, scale: 0.85 },
  visible: { opacity: 1, rotateX: 0, scale: 1, transition: { duration: 0.4, ease: "easeOut" } },
};

export default function Skills() {
  return (
    <section id="skills" className="relative mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <SectionHeading
        issue="02"
        title="Powers & Abilities"
        description="The arsenal behind every feature — battle-tested, production-proven."
      />

      <div className="flex flex-wrap justify-center gap-6">
        {skillCategories.map((category, i) => (
          <motion.div
            key={category.key}
            custom={i}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={cardVariants}
            style={{ transformPerspective: 1000, transformOrigin: "left center" }}
            className="comic-panel w-full p-6 sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]"
          >
            <h3 className="font-display text-xl tracking-wide text-web-cyan">{category.label}</h3>
            <motion.div
              variants={chipContainerVariants}
              className="mt-4 flex flex-wrap justify-center gap-2"
            >
              {category.skills.map((skill) => (
                <motion.span
                  key={skill}
                  variants={chipVariants}
                  whileHover={{ scale: 1.08, y: -2, rotateX: -8 }}
                  style={{ transformPerspective: 400 }}
                  data-cursor-hover
                  className="chip"
                >
                  {skill}
                </motion.span>
              ))}
            </motion.div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
