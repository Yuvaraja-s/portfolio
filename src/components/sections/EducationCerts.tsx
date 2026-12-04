import { motion, Variants } from "framer-motion";
import { Award, ExternalLink, GraduationCap } from "lucide-react";
import { certifications, education } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import TiltCard from "../ui/TiltCard";

const listVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, rotateX: -60 },
  visible: { opacity: 1, rotateX: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

export default function EducationCerts() {
  return (
    <section id="education" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="07"
        kicker="Education"
        title="Training"
        accent="arc."
        description="Engineering fundamentals first, then deliberate practice in full-stack and applied AI."
      />

      <div className="grid gap-8 md:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, rotateX: -80 }}
          whileInView={{ opacity: 1, rotateX: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformPerspective: 1000, transformOrigin: "top center" }}
        >
          <TiltCard className="p-7">
            <div className="flex items-center gap-3 text-web-cyan">
              <GraduationCap size={22} />
              <span className="font-mono text-xs uppercase tracking-widest">Education</span>
            </div>
            <h3 className="mt-4 font-display text-3xl font-semibold tracking-tight text-paper">{education.degree}</h3>
            <p className="mt-1 font-serif text-xl italic text-web-cyan">{education.school}</p>
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-paper/85">
              {education.period} · {education.location}
            </p>
            <p className="mt-4 border-t border-paper/10 pt-4 text-sm text-paper/85">
              {education.note}
            </p>
          </TiltCard>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, rotateX: -80 }}
          whileInView={{ opacity: 1, rotateX: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformPerspective: 1000, transformOrigin: "top center" }}
        >
          <TiltCard className="p-7">
            <div className="flex items-center gap-3 text-web-cyan">
              <Award size={22} />
              <span className="font-mono text-xs uppercase tracking-widest">Certifications</span>
            </div>
            <motion.ul
              variants={listVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              className="mt-4 space-y-4"
              style={{ transformPerspective: 600 }}
            >
              {certifications.map((cert) => (
                <motion.li
                  key={cert.title}
                  variants={itemVariants}
                  style={{ transformPerspective: 600, transformOrigin: "top" }}
                  className="border-t border-paper/10 pt-4 first:border-t-0 first:pt-0"
                >
                  <p className="font-display text-lg font-semibold leading-snug tracking-tight text-paper">{cert.title}</p>
                  <p className="mt-1 font-mono text-xs uppercase tracking-widest text-paper/85">
                    {cert.issuer} · {cert.year}
                  </p>
                  <p className="mt-2 text-sm text-paper/85">{cert.note}</p>
                  {cert.certUrl && (
                  <a
                    href={cert.certUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor-hover
                    className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-web-cyan transition-colors hover:text-web-red"
                  >
                    View Certificate <ExternalLink size={12} />
                  </a>
                  )}
                </motion.li>
              ))}
            </motion.ul>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
}
