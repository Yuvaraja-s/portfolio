import { motion } from "framer-motion";
import { ArrowUp, Facebook, Github, Instagram, Linkedin, Mail, MessageCircle } from "lucide-react";
import { profile } from "../../data/resume";
import { openMakingOf } from "../../lib/route";

const socials = [
  { href: `mailto:${profile.email}`, label: "Email", icon: Mail, hover: "hover:border-[color:var(--c-red)] hover:text-[color:var(--c-bone)]" },
  { href: profile.whatsapp, label: "WhatsApp", icon: MessageCircle, hover: "hover:border-[color:var(--c-red)] hover:text-[color:var(--c-bone)]", external: true },
  { href: profile.github, label: "GitHub", icon: Github, hover: "hover:border-[color:var(--c-red)] hover:text-[color:var(--c-bone)]", external: true },
  { href: profile.linkedin, label: "LinkedIn", icon: Linkedin, hover: "hover:border-[color:var(--c-red)] hover:text-[color:var(--c-bone)]", external: true },
  { href: profile.instagram, label: "Instagram", icon: Instagram, hover: "hover:border-[color:var(--c-red)] hover:text-[color:var(--c-bone)]", external: true },
  { href: profile.facebook, label: "Facebook", icon: Facebook, hover: "hover:border-[color:var(--c-red)] hover:text-[color:var(--c-bone)]", external: true },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-ink-950/80 px-5 pb-28 pt-16 sm:pb-10 backdrop-blur-xl sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-10">
        <p
          aria-hidden
          className="select-none font-display text-[clamp(3rem,15vw,13rem)] font-bold leading-[0.8] tracking-[0.02em] text-outline"
        >
          {profile.first.toUpperCase()}
        </p>

        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            {socials.map(({ href, label, icon: Icon, hover, external }) => (
              <motion.a
                key={label}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer" : undefined}
                aria-label={label}
                whileHover={{ rotateY: 180 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                style={{ transformPerspective: 200 }}
                className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 text-mist transition-colors ${hover}`}
              >
                <Icon size={18} />
              </motion.a>
            ))}
          </div>

          <a
            href="#top"
            className="hit flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-mist transition-colors hover:text-paper"
          >
            <ArrowUp size={14} /> Back to top
          </a>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 pt-6 font-mono text-[11px] text-mist sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {profile.name}
          </p>
          <p>
            Hand-built with React, Three.js and a lot of shaders. No templates.{" "}
            <button type="button" data-tour="making-of" onClick={openMakingOf} className="hit text-[color:var(--c-bone)] underline decoration-[color:var(--c-red)] underline-offset-4">
              See how it was built →
            </button>{" "}
            <a href={`${import.meta.env.BASE_URL}themes/`} className="hit text-[color:var(--c-bone)] underline decoration-[color:var(--c-red)] underline-offset-4">
              Past versions →
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
