import { motion } from "framer-motion";
import { ArrowDown, Download, FolderGit2, Play } from "lucide-react";
import { profile } from "../../data/resume";
import { tour } from "../../lib/tour";
import { useEntered } from "../../lib/intro";
import { useWorldChoice } from "../../lib/experience";
import { chapterReadout } from "../../worlds/chapters";

const ease = [0.16, 1, 0.3, 1] as const;

/** The surface: name, the one line to remember, and the ways in. */
export default function Hero() {
  // Intro plays once the visitor has come through the loader.
  const go = useEntered();
  const world = useWorldChoice();
  const show = (delay: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: go ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.9, delay, ease },
  });

  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col justify-center px-5 pb-28 pt-32 sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <motion.p {...show(0.1)} className="font-mono text-[11px] uppercase tracking-[0.24em] text-web-champagne">
          {chapterReadout("top", world)}
        </motion.p>

        <motion.h1
          {...show(0.25)}
          data-tour="hero-name"
          className="mt-5 w-fit font-hero text-[clamp(2.75rem,7vw,5.5rem)] leading-[1] text-paper"
        >
          {profile.name}
        </motion.h1>

        <motion.p {...show(0.45)} className="mt-5 max-w-3xl text-balance font-display text-[clamp(1.35rem,2.6vw,2rem)] leading-snug text-web-champagne">
          Full stack developer who builds end to end.
        </motion.p>

        <motion.p {...show(0.6)} className="mt-6 max-w-xl text-balance text-base leading-relaxed text-mist">
          {profile.tagline}
        </motion.p>

        <motion.p {...show(0.7)} className="mt-4 font-mono text-[11px] uppercase tracking-[0.24em] text-mist">
          {profile.subtitle}
        </motion.p>

        <motion.div {...show(0.85)} data-tour="hero-cta" className="mt-10 flex w-fit flex-wrap items-center gap-3">
          <button type="button" onClick={() => tour.start()} className="btn-primary">
            <Play size={15} className="fill-current" /> Take the 3D tour
          </button>
          <a href="#projects" className="btn-ghost">
            <FolderGit2 size={15} /> View work
          </a>
          <a href={profile.resumeUrl} download className="btn-ghost">
            <Download size={15} /> Resume
          </a>
        </motion.div>
      </div>

      <motion.a
        href="#about"
        aria-label="Scroll to dive to the About section"
        initial={{ opacity: 0 }}
        animate={go ? { opacity: 1 } : undefined}
        transition={{ duration: 0.8, delay: 1.3 }}
        className="hit absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-mist transition-colors hover:text-paper"
      >
        Scroll to dive
        <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
          <ArrowDown size={14} />
        </motion.span>
      </motion.a>
    </section>
  );
}
