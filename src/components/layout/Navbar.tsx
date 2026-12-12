import { useEffect, useState } from "react";
import { openMakingOf } from "../../lib/route";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Menu, Play, X } from "lucide-react";
import { profile } from "../../data/resume";
import { tour } from "../../lib/tour";
import SoundToggle from "./SoundToggle";
import MotionToggle from "./MotionToggle";
import { hasVideo } from "../../worlds/city/media";
import { useChapter } from "../hud/useChapter";
import { useEscape } from "../../lib/escape";

/** One link per chapter, in story order; `chapter` is the chapter it opens (0..5). */
const links = [
  { href: "#top", label: "Home", chapter: 0 },
  { href: "#about", label: "About", chapter: 1 },
  { href: "#services", label: "Skills", chapter: 2 },
  { href: "#projects", label: "Projects", chapter: 3 },
  { href: "#experience", label: "Experience", chapter: 4 },
  { href: "#contact", label: "Contact", chapter: 5 },
];

const springy = { type: "spring", stiffness: 420, damping: 32 } as const;

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const chapter = useChapter();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);
  useEscape(open, () => setOpen(false));

  return (
    <header className="fixed inset-x-0 top-0 z-[80] flex justify-center px-3 pt-3 sm:px-6 sm:pt-4">
      {/* floating frosted-glass pill, iOS-dynamic-island style once scrolled */}
      <motion.nav
        layout
        transition={springy}
        className={`flex w-full items-center justify-between gap-4 border border-paper/10 px-5 py-3 backdrop-blur-xl sm:px-6 ${
          scrolled
            ? "max-w-5xl rounded-full bg-ink-950/70 shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
            : "max-w-6xl rounded-2xl bg-ink-950/20"
        }`}
      >
        <a
          href="#top"
          aria-label="Yuvaraja Selvapandi, back to top"
          className="hit flex shrink-0 items-center gap-2 font-display text-lg font-semibold tracking-[0.02em] text-paper"
        >
          <motion.span
            className="block h-10 w-10 shrink-0 overflow-hidden rounded-full border border-web-champagne/50 bg-ink-900"
          >
            <img
              src={profile.photoUrl}
              alt=""
              width={40}
              height={40}
              decoding="async"
              className="h-full w-full object-cover object-top"
            />
          </motion.span>
          <span className={`hidden sm:inline ${scrolled ? "lg:hidden" : ""}`}>yuvaraja</span>
        </a>

        <ul className="hidden shrink-0 items-center gap-5 font-display text-[13px] font-medium uppercase tracking-[0.12em] text-mist md:flex lg:gap-7">
          {links.map((link) => {
            const on = link.chapter === chapter;
            return (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={on ? "location" : undefined}
                  className={`relative block whitespace-nowrap py-1 transition-colors hover:text-paper ${on ? "text-paper" : ""}`}
                >
                  {link.label}
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 -bottom-0.5 h-[2px] origin-left bg-night-red transition-transform duration-300 ${on ? "scale-x-100" : "scale-x-0"}`}
                  />
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex shrink-0 items-center gap-3">
          <SoundToggle />
          {hasVideo() && <MotionToggle />}
          <motion.button
            type="button"
            onClick={() => tour.start()}
            whileTap={{ scale: 0.92 }}
            transition={springy}
            aria-label="Start the guided 3D tour"
            className="hit inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-paper min-h-[40px] px-4 py-2 font-mono text-xs font-medium uppercase tracking-widest text-ink-950 transition-colors hover:bg-web-champagne"
          >
            <Play size={12} className="fill-current" /> Tour
          </motion.button>
          <motion.a
            href={profile.resumeUrl}
            download
            whileTap={{ scale: 0.92 }}
            transition={springy}
            aria-label="Download résumé"
            className="hidden items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-white/5 px-4 py-2 font-mono text-xs uppercase tracking-widest text-paper transition-colors hover:border-web-champagne hover:text-web-champagne sm:inline-flex"
          >
            <Download size={14} /> <span className={scrolled ? "lg:hidden" : ""}>Resume</span>
          </motion.a>
          <motion.button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
            whileTap={{ scale: 0.88 }}
            transition={springy}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-paper md:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </motion.button>
        </div>
      </motion.nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={springy}
            className="absolute inset-x-3 top-[calc(100%+8px)] rounded-3xl border border-paper/10 bg-ink-950/95 px-5 pb-6 pt-4 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:inset-x-6 md:hidden"
          >
            <ul className="flex flex-col gap-1 font-display text-sm font-medium uppercase tracking-widest text-mist">
              {links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={link.chapter === chapter ? "location" : undefined}
                    className={`block border-b border-paper/10 py-3 transition-colors hover:text-web-gold ${link.chapter === chapter ? "text-paper" : ""}`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <motion.a
                  href={profile.resumeUrl}
                  download
                  onClick={() => setOpen(false)}
                  whileTap={{ scale: 0.96 }}
                  transition={springy}
                  className="mt-3 flex items-center justify-center gap-2 rounded-full border border-web-champagne/60 bg-web-champagne/10 py-3 text-web-champagne"
                >
                  <Download size={14} /> Download Resume
                </motion.a>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openMakingOf();
              }}
              className="mt-5 block w-full text-left font-mono text-xs uppercase tracking-[0.25em] text-mist underline-offset-4 hover:text-web-champagne hover:underline"
            >
              How this site was built →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
