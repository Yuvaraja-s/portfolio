import { lazy } from "react";
import { Download, Mail, MessageCircle, Phone, Play } from "lucide-react";
import { profile } from "../../data/resume";
import { tour } from "../../lib/tour";
import BriefBuilder from "./BriefBuilder";
import ChapterHeader from "../type/ChapterHeader";
import LabSlot from "../lab/shared/LabSlot";
import { chapterOfSection } from "../../worlds/city/chapters";
import { contactLinks } from "./contactLinks";
import "./swing.css";
import "./studio/studio.css";

// Loaded on demand; the links below carry the same addresses, so the stand-ins only hold the room.
const ContactTicket = lazy(() => import("./ContactTicket"));
const Merci = lazy(() => import("../lab/Merci/Merci"));

/**
 * Chapter 06, The Final Swing: the camera pulls back over the city as the
 * hero swings away, and the page closes on every way to reach the owner —
 * the contact panel, the torn ticket, the same links as plain text, the
 * brief builder — then a thank-you in ten languages.
 */
export default function Contact() {
  return (
    <section id="contact" className="swing relative mx-auto max-w-6xl overflow-x-clip px-5 py-32 sm:px-8">
      <ChapterHeader chapter={chapterOfSection("contact")} />
      {/* The close: the line huge behind, everything to act on in front of it. */}
      <h3 className="studio-close-line">Your next mission starts here.</h3>
      <div className="studio-close-front">
      <p className="swing-caption t-body">Got a system worth building? Send word. I read and answer every message myself.</p>

      <div className="swing-grid">
        <div className="glass p-8 text-center sm:p-12">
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

        <div className="swing-ticket">
          <LabSlot fallback={<div className="swing-ticket-plain" aria-hidden />}>
            <ContactTicket />
          </LabSlot>
        </div>
      </div>

      <nav aria-label="Reach me" className="swing-links">
        <ul>
          {contactLinks().map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                className="t-hud swing-link"
                {...(/^https?:/.test(l.href) ? { target: "_blank", rel: "noreferrer" } : {})}
                {...(l.href === profile.resumeUrl ? { download: true } : {})}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="text-center">
        <BriefBuilder />
      </div>

      <div className="swing-merci">
        <LabSlot fallback={<div className="swing-merci-plain" aria-hidden />}>
          <Merci />
        </LabSlot>
      </div>
      </div>
    </section>
  );
}
