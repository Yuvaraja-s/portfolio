import { Download, Mail, MessageCircle, Phone, Play } from "lucide-react";
import { profile } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import DepthCard from "../ui/DepthCard";
import MagneticButton from "../ui/MagneticButton";
import Reveal from "../ui/Reveal";
import { tour } from "../../lib/tour";

export default function Contact() {
  return (
    <section id="contact" className="relative mx-auto max-w-5xl overflow-x-clip px-5 py-32 text-center sm:px-8">
      <SectionHeading
        index="08"
        kicker="Contact"
        title="Let's build"
        accent="something real."
        description="Got a system worth building? Send word. I read and answer every message myself."
        align="center"
      />

      <Reveal variant="wipe" className="relative mx-auto max-w-2xl">
        <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center" aria-hidden>
          <span className="absolute h-72 w-72 animate-pulse-glow rounded-full bg-web-gold/10 blur-3xl" />
          <span
            className="absolute h-96 w-96 animate-pulse-glow rounded-full bg-web-champagne/[0.07] blur-3xl"
            style={{ animationDelay: "0.7s" }}
          />
        </div>
        <DepthCard>
        <div className="glass p-8 sm:p-12">
          <p className="text-base text-paper sm:text-lg">
            Full-stack builds, Web3 integrations, AI assistants, or a system that needs hardening. Whatever it
            is, let's talk.
          </p>

          <div data-tour="contact-actions" className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <MagneticButton href={`mailto:${profile.email}`}>
              <Mail size={16} /> Email me
            </MagneticButton>
            <MagneticButton href={profile.whatsapp} target="_blank" variant="outline">
              <MessageCircle size={16} /> WhatsApp
            </MagneticButton>
            <MagneticButton href={profile.resumeUrl} download variant="outline">
              <Download size={16} /> Résumé
            </MagneticButton>
          </div>

          <div className="mt-8 flex flex-col items-center gap-3 font-mono text-xs uppercase tracking-widest text-paper sm:flex-row sm:justify-center sm:gap-6">
            <a
              href={`mailto:${profile.email}`}
              className="flex items-center gap-2 normal-case tracking-normal transition-colors hover:text-web-champagne"
            >
              <Mail size={14} /> {profile.email}
            </a>
            <a
              href={`tel:${profile.phone.replace(/\s+/g, "")}`}
              className="flex items-center gap-2 transition-colors hover:text-web-champagne"
            >
              <Phone size={14} /> {profile.phone}
            </a>
          </div>

          <button
            type="button"
            onClick={() => tour.start()}
            className="mt-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-mist transition-colors hover:text-web-champagne"
          >
            <Play size={12} /> Replay the guided tour
          </button>
        </div>
        </DepthCard>
      </Reveal>
    </section>
  );
}
