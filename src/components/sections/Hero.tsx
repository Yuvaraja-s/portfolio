import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ChevronDown, Download, FolderGit2 } from "lucide-react";
import { profile } from "../../data/resume";
import MagneticButton from "../ui/MagneticButton";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const tiltSpring = { stiffness: 120, damping: 18, mass: 0.6 };

export default function Hero() {
  const isMobile = useIsMobile();
  const reducedMotion = usePrefersReducedMotion();
  const tiltEnabled = !isMobile && !reducedMotion;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [14, -14]), tiltSpring);
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-14, 14]), tiltSpring);

  const wrapperRef = useRef<HTMLDivElement>(null);

  const onMouseMove = (e: React.MouseEvent) => {
    if (!tiltEnabled || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const onMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <section
      id="top"
      ref={wrapperRef}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 py-32 text-center [perspective:1200px] sm:px-8"
    >
      <motion.div
        style={tiltEnabled ? { rotateX, rotateY } : undefined}
        className="flex flex-col items-center [transform-style:preserve-3d]"
      >
        <motion.span
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="eyebrow-tag mb-5"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-web-red" />
          Origin Story · {profile.location}
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="glitch-once font-display text-[15vw] leading-[0.95] tracking-wide text-paper sm:text-7xl md:text-8xl"
        >
          <span className="text-web-red">{profile.first}</span>
          <br />
          {profile.last}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.45 }}
          className="mt-6 font-mono text-sm uppercase tracking-[0.25em] text-web-cyan sm:text-base"
        >
          {profile.title} · {profile.subtitle}
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-6 max-w-xl text-balance text-sm text-paper/70 sm:text-base"
        >
          {profile.tagline}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.75 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <MagneticButton href="#projects">
            <FolderGit2 size={18} /> View Work
          </MagneticButton>
          <MagneticButton href={profile.resumeUrl} download variant="outline">
            <Download size={18} /> Resume
          </MagneticButton>
        </motion.div>
      </motion.div>

      <motion.a
        href="#about"
        data-cursor-hover
        aria-label="Scroll to About section"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 1.1 }}
        className="absolute bottom-9 flex animate-float flex-col items-center gap-2 text-paper/50"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.3em]">Scroll</span>
        <ChevronDown size={18} />
      </motion.a>
    </section>
  );
}
