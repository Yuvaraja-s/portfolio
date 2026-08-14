import { motion } from "framer-motion";
import { Download, Mail, MessageCircle, Phone } from "lucide-react";
import { profile } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import MagneticButton from "../ui/MagneticButton";
import ComicPanel from "../ui/ComicPanel";

export default function Contact() {
  return (
    <section id="contact" className="relative mx-auto max-w-4xl px-5 py-28 text-center sm:px-8">
      <SectionHeading
        issue="07"
        title="Signal for Backup"
        description="Got a system worth building? Send word — I read every message myself."
      />

      <motion.div
        initial={{ opacity: 0, rotateX: -50, y: 20 }}
        whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformPerspective: 1200, transformOrigin: "top center" }}
        className="relative mx-auto max-w-2xl"
      >
        <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center" aria-hidden>
          <span className="absolute h-72 w-72 animate-pulse-glow rounded-full bg-web-red/25 blur-3xl" />
          <span
            className="absolute h-96 w-96 animate-pulse-glow rounded-full bg-web-cyan/15 blur-3xl"
            style={{ animationDelay: "0.7s" }}
          />
          <span
            className="absolute h-[30rem] w-[30rem] animate-pulse-glow rounded-full bg-web-blue/15 blur-3xl"
            style={{ animationDelay: "1.4s" }}
          />
        </div>
        <ComicPanel>
          <p className="text-base text-paper/70 sm:text-lg">
            Full-stack builds, Web3 integrations, or a system that needs hardening —
            whatever it is, let's talk.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton href={`mailto:${profile.email}`}>
              <Mail size={18} /> Email Me
            </MagneticButton>
            <MagneticButton href={profile.whatsapp} target="_blank" variant="outline">
              <MessageCircle size={18} /> WhatsApp
            </MagneticButton>
          </div>

          <div className="mt-8 flex flex-col items-center gap-3 font-mono text-xs uppercase tracking-widest text-paper/50 sm:flex-row sm:justify-center sm:gap-6">
            <a
              href={`mailto:${profile.email}`}
              data-cursor-hover
              className="flex items-center gap-2 transition-colors hover:text-web-cyan"
            >
              <Mail size={14} /> {profile.email}
            </a>
            <a
              href={`tel:${profile.phone.replace(/\s+/g, "")}`}
              data-cursor-hover
              className="flex items-center gap-2 transition-colors hover:text-web-cyan"
            >
              <Phone size={14} /> {profile.phone}
            </a>
          </div>

          <div className="mt-8">
            <MagneticButton href={profile.resumeUrl} download variant="outline">
              <Download size={18} /> Download Résumé
            </MagneticButton>
          </div>
        </ComicPanel>
      </motion.div>
    </section>
  );
}
