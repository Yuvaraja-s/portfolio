import { motion } from "framer-motion";
import { Award, GraduationCap } from "lucide-react";
import { certifications, education } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";

export default function EducationCerts() {
  return (
    <section id="education" className="relative mx-auto max-w-5xl px-5 py-28 sm:px-8">
      <SectionHeading
        issue="05"
        title="Training Arc"
        description="Every hero trains before the first mission."
      />

      <div className="grid gap-8 md:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
          className="comic-panel p-7"
        >
          <div className="flex items-center gap-3 text-web-cyan">
            <GraduationCap size={22} />
            <span className="font-mono text-xs uppercase tracking-widest">Education</span>
          </div>
          <h3 className="mt-3 font-display text-2xl text-paper">{education.degree}</h3>
          <p className="mt-1 text-sm text-paper/60">{education.school}</p>
          <p className="mt-3 font-mono text-xs uppercase tracking-widest text-paper/40">
            {education.period} · {education.location}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="comic-panel p-7"
        >
          <div className="flex items-center gap-3 text-web-cyan">
            <Award size={22} />
            <span className="font-mono text-xs uppercase tracking-widest">Certifications</span>
          </div>
          <ul className="mt-4 space-y-4">
            {certifications.map((cert) => (
              <li
                key={cert.title}
                className="border-t border-paper/10 pt-4 first:border-t-0 first:pt-0"
              >
                <p className="font-display text-lg leading-snug text-paper">{cert.title}</p>
                <p className="mt-1 font-mono text-xs uppercase tracking-widest text-paper/40">
                  {cert.issuer} · {cert.year}
                </p>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
