import { ArrowUp, Github, Linkedin, Mail } from "lucide-react";
import { profile } from "../../data/resume";

export default function Footer() {
  return (
    <footer className="relative border-t-2 border-web-red/20 bg-ink-950 px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center">
        <span className="eyebrow-tag">— End of Issue —</span>

        <div className="flex items-center gap-4">
          <a
            href={`mailto:${profile.email}`}
            data-cursor-hover
            aria-label="Email"
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper/30 text-paper/80 transition-colors hover:border-web-red hover:text-web-red"
          >
            <Mail size={18} />
          </a>
          <a
            href={profile.github}
            target="_blank"
            rel="noreferrer"
            data-cursor-hover
            aria-label="GitHub"
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper/30 text-paper/80 transition-colors hover:border-web-blue hover:text-web-blue"
          >
            <Github size={18} />
          </a>
          <a
            href={profile.linkedin}
            target="_blank"
            rel="noreferrer"
            data-cursor-hover
            aria-label="LinkedIn"
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper/30 text-paper/80 transition-colors hover:border-web-cyan hover:text-web-cyan"
          >
            <Linkedin size={18} />
          </a>
        </div>

        <a
          href="#top"
          data-cursor-hover
          className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-paper/50 transition-colors hover:text-paper"
        >
          <ArrowUp size={14} /> Back to top
        </a>

        <p className="font-mono text-[11px] text-paper/30">
          © {new Date().getFullYear()} {profile.name}. Built from scratch, no template.
        </p>
      </div>
    </footer>
  );
}
