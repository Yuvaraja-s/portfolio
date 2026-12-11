import { Download, Mail, MessageCircle, Phone, Play } from "lucide-react";
import { profile } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import { tour } from "../../lib/tour";
import BriefBuilder from "./BriefBuilder";
import ChapterHeader from "../type/ChapterHeader";
import { chapterOfSection } from "../../worlds/city/chapters";

export default function Contact() {
  return (
    <section id="contact" className="relative mx-auto max-w-5xl overflow-x-clip px-5 py-32 text-center sm:px-8">
      <ChapterHeader chapter={chapterOfSection("contact")} />
      <ChapterHeading
        id="contact"
        title="Let's Build Something Real"
        caption="Got a system worth building? Send word. I read and answer every message myself."
        align="center"
      />

      <div className="relative mx-auto max-w-2xl">
        <div className="glass p-8 sm:p-12">
          <p className="text-base text-paper sm:text-lg">
            Full-stack builds, Web3 integrations, AI assistants, or a system that needs hardening. Whatever it
            is, let's talk.
          </p>

          <div data-tour="contact-actions" className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href={`mailto:${profile.email}`} className="btn-primary">
              <Mail size={15} /> Email me
            </a>
            <a href={profile.whatsapp} target="_blank" rel="noreferrer" className="btn-ghost">
              <MessageCircle size={15} /> WhatsApp
            </a>
            <a href={profile.resumeUrl} download className="btn-ghost">
              <Download size={15} /> Résumé
            </a>
          </div>

          <div className="mt-8 flex flex-col items-center gap-7 font-mono text-xs text-paper/85 sm:flex-row sm:justify-center sm:gap-6">
            <a
              href={`mailto:${profile.email}`}
              className="hit flex items-center gap-2 normal-case tracking-normal transition-colors hover:text-web-champagne"
            >
              <Mail size={14} /> {profile.email}
            </a>
            <a
              href={`tel:${profile.phone.replace(/\s+/g, "")}`}
              className="hit flex items-center gap-2 transition-colors hover:text-web-champagne"
            >
              <Phone size={14} /> {profile.phone}
            </a>
          </div>

          <button
            type="button"
            onClick={() => tour.start()}
            className="hit mt-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-mist transition-colors hover:text-web-champagne"
          >
            <Play size={12} /> Replay the guided tour
          </button>
        </div>
      </div>

      <BriefBuilder />
    </section>
  );
}
