import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";
import { education } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import TiltCard from "../ui/TiltCard";
import CollideItem from "../ui/CollideItem";
import CertDeck from "./CertDeck";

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

      <div data-collide-grid className="grid items-start gap-8 md:grid-cols-2">
        <CollideItem accent="#4de3ff">
        <motion.div
          initial={{ opacity: 0, rotateX: -80 }}
          whileInView={{ opacity: 1, rotateX: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformPerspective: 1000, transformOrigin: "top center" }}
          data-tour="education-card"
        >
          <TiltCard className="p-7" holo>
            <div className="flex items-center gap-3 text-web-cyan">
              <GraduationCap size={22} />
              <span className="font-mono text-xs uppercase tracking-widest">Education</span>
            </div>
            <h3 className="mt-4 font-display text-3xl font-semibold tracking-tight text-paper">{education.degree}</h3>
            <p className="mt-1 font-serif text-xl italic text-web-cyan">{education.school}</p>
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-paper/85">{education.period}</p>
            <p className="mt-4 border-t border-paper/10 pt-4 text-sm text-paper/85">{education.note}</p>
          </TiltCard>
        </motion.div>
        </CollideItem>

        <CollideItem accent="#e4123a">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <CertDeck />
        </motion.div>
        </CollideItem>
      </div>
    </section>
  );
}
