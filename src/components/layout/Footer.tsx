import { ArrowUp, Facebook, Github, Instagram, Linkedin, Mail, MessageCircle } from "lucide-react";
import { profile } from "../../data/resume";

const socials = [
  { href: `mailto:${profile.email}`, label: "Email", icon: Mail, hover: "hover:border-web-red hover:text-web-red" },
  { href: profile.whatsapp, label: "WhatsApp", icon: MessageCircle, hover: "hover:border-emerald-400 hover:text-emerald-400", external: true },
  { href: profile.github, label: "GitHub", icon: Github, hover: "hover:border-web-blue hover:text-web-blue", external: true },
  { href: profile.linkedin, label: "LinkedIn", icon: Linkedin, hover: "hover:border-web-cyan hover:text-web-cyan", external: true },
  { href: profile.instagram, label: "Instagram", icon: Instagram, hover: "hover:border-pink-400 hover:text-pink-400", external: true },
  { href: profile.facebook, label: "Facebook", icon: Facebook, hover: "hover:border-sky-400 hover:text-sky-400", external: true },
];

export default function Footer() {
  return (
    <footer className="relative border-t-2 border-web-red/20 bg-ink-950 px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center">
        <span className="eyebrow-tag">— End of Issue —</span>

        <div className="flex flex-wrap items-center justify-center gap-4">
          {socials.map(({ href, label, icon: Icon, hover, external }) => (
            <a
              key={label}
              href={href}
              target={external ? "_blank" : undefined}
              rel={external ? "noreferrer" : undefined}
              data-cursor-hover
              aria-label={label}
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper/30 text-paper/80 transition-colors ${hover}`}
            >
              <Icon size={18} />
            </a>
          ))}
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
