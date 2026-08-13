import { motion } from "framer-motion";
import { profile, stats } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import StatCounter from "../ui/StatCounter";

export default function About() {
  return (
    <section id="about" className="relative mx-auto max-w-6xl px-5 py-28 sm:px-8">
      <SectionHeading
        issue="01"
        title="About the Developer"
        description="Every hero has an origin story. Here's mine — written in JavaScript."
      />

      <div className="grid gap-12 md:grid-cols-[minmax(0,300px)_1fr] md:items-center">
        <motion.div
          initial={{ opacity: 0, x: -30, rotate: -3 }}
          whileInView={{ opacity: 1, x: 0, rotate: -2 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="comic-panel mx-auto w-full max-w-xs overflow-hidden p-0"
        >
          <img
            src={profile.photoUrl}
            alt={profile.name}
            className="aspect-[4/5] w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, delay: 0.15 }}
        >
          <p className="text-balance text-base leading-relaxed text-paper/80 sm:text-lg">
            {profile.summary}
          </p>
          <p className="mt-4 text-sm text-paper/50">
            Based in {profile.location}. Currently building{" "}
            <span className="text-web-cyan">production Web3 systems</span> for a renewable-energy
            product team.
          </p>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {stats.map((s) => (
              <StatCounter key={s.label} value={s.value} label={s.label} />
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
