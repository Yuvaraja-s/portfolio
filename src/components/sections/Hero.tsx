import { useRef } from "react";
import { createPortal } from "react-dom";
import {
  motion,
  MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  Variants,
} from "framer-motion";
import { ArrowDownRight, Download, FolderGit2, Play } from "lucide-react";
import { profile, stackLayers } from "../../data/resume";
import MagneticButton from "../ui/MagneticButton";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { tour } from "../../lib/tour";
import { useEntered } from "../../lib/intro";
import { world } from "../../lib/world";

const tiltSpring = { stiffness: 110, damping: 18, mass: 0.6 };

const letters: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.045, delayChildren: 0.3 } },
};

const letter: Variants = {
  hidden: { y: "110%", rotateX: -90, opacity: 0 },
  visible: { y: "0%", rotateX: 0, opacity: 1, transition: { duration: 1, ease: [0.16, 1, 0.3, 1] } },
};

const marquee = stackLayers.flatMap((l) => l.skills).slice(0, 22);

/**
 * One letter of the name in the hero dive: as the camera plunges, the
 * letters split from the centre and fly past the lens, each on its own line.
 */
function DriftLetter({ p, i, n, soft, children }: { p: MotionValue<number>; i: number; n: number; soft: boolean; children: React.ReactNode }) {
  const side = i - (n - 1) / 2;
  const lift = ((i * 37) % 5) - 2; // a fixed, uneven spread per letter
  const range = [0.12, 0.72];
  const x = useTransform(p, range, ["0vw", `${side * 9}vw`]);
  const y = useTransform(p, range, ["0vh", `${lift * 7 - 6}vh`]);
  const scale = useTransform(p, range, [1, 2.6 + Math.abs(side) * 0.25]);
  const rotate = useTransform(p, range, [0, side * 7]);
  const opacity = useTransform(p, [0.4, 0.72], [1, 0]);
  const filter = useTransform(p, [0.3, 0.72], ["blur(0px)", "blur(10px)"]);
  return (
    <motion.span
      aria-hidden
      style={{ x, y, scale, rotate, opacity, ...(soft ? {} : { filter }) }}
      className="-mb-[0.12em] -mr-[0.14em] -mt-[0.14em] inline-block overflow-hidden pb-[0.16em] pr-[0.14em] pt-[0.14em] align-bottom will-change-transform"
    >
      {children}
    </motion.span>
  );
}

export default function Hero() {
  const isMobile = useIsMobile();
  // Intro plays once the visitor has come through the boot loader.
  const go = useEntered();
  const reducedMotion = usePrefersReducedMotion();
  const tiltEnabled = !isMobile && !reducedMotion;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [8, -8]), tiltSpring);
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-10, 10]), tiltSpring);
  const wrapperRef = useRef<HTMLElement>(null);
  // Which way the letters' extruded depth leans: it shifts with the pointer,
  // as if you were looking round the side of the letters.
  const ex = useSpring(useTransform(rawX, [-0.5, 0.5], [1.5, -0.3]), tiltSpring);
  const ey = useSpring(useTransform(rawY, [-0.5, 0.5], [1.4, 0.4]), tiltSpring);
  const nameRef = useRef<HTMLHeadingElement>(null);
  useMotionValueEvent(ex, "change", (v) => nameRef.current?.style.setProperty("--ex", v.toFixed(3)));
  useMotionValueEvent(ey, "change", (v) => nameRef.current?.style.setProperty("--ey", v.toFixed(3)));

  // The pinned hero dive (off for reduced motion): scroll progress drives the
  // camera (world.dive), the letters splitting past the lens and the surface flash.
  const diving = !reducedMotion;
  const { scrollYProgress: diveP } = useScroll({ target: wrapperRef, offset: ["start start", "end end"] });
  const { scrollYProgress: leaving } = useScroll({ target: wrapperRef, offset: ["end end", "end start"] });
  useMotionValueEvent(diveP, "change", (v) => {
    world.dive = diving ? v : 0;
  });
  const fadeOut = useTransform(diveP, [0, 0.22], [1, 0]);
  const fadeUp = useTransform(diveP, [0, 0.22], [0, -40]);
  const flash = useTransform(diveP, [0.7, 0.84], [0, 1]);
  const clear = useTransform(leaving, [0, 0.4], [1, 0]);
  const surface = useTransform([flash, clear], ([a, b]: number[]) => a * b);
  const ring = useTransform(diveP, [0.72, 1], [0, 1]);
  const ringScales = [
    useTransform(ring, [0, 1], [0.2, 4.5]),
    useTransform(ring, [0.15, 1], [0.2, 3.9]),
    useTransform(ring, [0.3, 1], [0.2, 3.3]),
  ];
  const ringFade = useTransform(ring, [0, 0.3, 1], [0, 1, 0.2]);

  const onMouseMove = (e: React.MouseEvent) => {
    if (!tiltEnabled || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  return (
    <section
      id="top"
      ref={wrapperRef}
      onMouseMove={onMouseMove}
      onMouseLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
      className={`relative ${diving ? "h-[260svh]" : "min-h-[100svh]"}`}
    >
      <div
        className={`${diving ? "sticky top-0 h-[100svh]" : "relative min-h-[100svh]"} flex flex-col justify-center overflow-hidden px-5 pb-24 pt-32 [perspective:1400px] sm:px-8`}
      >
      <motion.div
        style={tiltEnabled ? { rotateX, rotateY } : undefined}
        className="mx-auto w-full max-w-7xl [transform-style:preserve-3d]"
      >
        <h1 ref={nameRef} data-tour="hero-name" className="[transform:translateZ(90px)]">
          <motion.span
            variants={letters}
            initial="hidden"
            animate={go ? "visible" : "hidden"}
            aria-label={profile.first}
            className="hero-3d block whitespace-nowrap font-hero text-[clamp(2.3rem,10.6vw,9.5rem)] font-black leading-[0.95] tracking-[-0.015em] text-paper [perspective:900px]"
          >
            {profile.first.toUpperCase().split("").map((ch, i) => (
              <DriftLetter key={i} p={diveP} i={i} n={profile.first.length} soft={isMobile}>
                <motion.span
                  variants={letter}
                  whileHover={reducedMotion ? undefined : { y: "-0.08em", rotateX: 22, transition: { type: "spring", stiffness: 400, damping: 14 } }}
                  className="inline-block origin-bottom"
                >
                  {ch}
                </motion.span>
              </DriftLetter>
            ))}
          </motion.span>
          <motion.span style={{ opacity: fadeOut, y: fadeUp }} className="block">
            <motion.span
              initial={{ opacity: 0, x: -40, filter: "blur(14px)" }}
              animate={go ? { opacity: 1, x: 0, filter: "blur(0px)" } : undefined}
              transition={{ duration: 1.2, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="mt-3 block pl-[0.06em] font-hero text-[clamp(0.85rem,3.6vw,2rem)] font-light uppercase leading-none tracking-[0.42em] text-mist"
            >
              {profile.last}
            </motion.span>
          </motion.span>
        </h1>

        <motion.div style={{ opacity: fadeOut, y: fadeUp }} className="[transform-style:preserve-3d]">
        <div className="mt-10 grid max-w-3xl gap-8 [transform:translateZ(40px)] md:grid-cols-[auto_1fr] md:items-start">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={go ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, delay: 1.1 }}
            className="font-mono text-xs font-semibold uppercase leading-relaxed tracking-[0.25em] text-paper"
          >
            {profile.title}
            <br />
            <span className="text-web-champagne [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">{profile.subtitle}</span>
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={go ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, delay: 1.25 }}
            className="max-w-md text-balance text-sm leading-relaxed text-paper sm:text-base"
          >
            {profile.tagline}
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={go ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.7, delay: 1.4 }}
          data-tour="hero-cta"
          className="mt-10 flex w-fit flex-wrap items-center gap-3 [transform:translateZ(40px)]"
        >
          <MagneticButton onClick={() => tour.start()}>
            <Play size={16} className="fill-current" /> Take the 3D tour
          </MagneticButton>
          <MagneticButton href="#projects" variant="outline">
            <FolderGit2 size={16} /> View work
          </MagneticButton>
          <MagneticButton href={profile.resumeUrl} download variant="outline">
            <Download size={16} /> Resume
          </MagneticButton>
        </motion.div>
        </motion.div>
      </motion.div>

      <motion.div style={{ opacity: fadeOut }} className="pointer-events-none absolute inset-0">
      {/* tech marquee */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={go ? { opacity: 1 } : undefined}
        transition={{ duration: 1, delay: 1.7 }}
        className="absolute inset-x-0 bottom-6 flex items-center gap-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]"
        aria-hidden
      >
        <div className="flex shrink-0 animate-marquee gap-8 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.3em] text-mist">
          {[...marquee, ...marquee].map((s, i) => (
            <span key={i} className="flex items-center gap-8">
              {s} <span className="text-web-gold">✦</span>
            </span>
          ))}
        </div>
      </motion.div>

      <motion.a
        href="#about"
        data-cursor-hover
        aria-label="Scroll to About section"
        initial={{ opacity: 0 }}
        animate={go ? { opacity: 1 } : undefined}
        transition={{ duration: 0.6, delay: 1.8 }}
        className="pointer-events-auto absolute bottom-16 right-6 hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-mist transition-colors hover:text-paper sm:right-10 sm:flex"
      >
        Scroll to fly <ArrowDownRight size={14} />
      </motion.a>

      <motion.p
        initial={{ opacity: 0 }}
        animate={go ? { opacity: 1 } : undefined}
        transition={{ duration: 0.6, delay: 2 }}
        aria-hidden
        className="pointer-events-none absolute bottom-16 left-6 hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-paper sm:left-10 lg:flex"
      >
        <span className="text-web-champagne">✦</span> Click empty space for a shockwave
      </motion.p>
      </motion.div>
      </div>

      {/* Breaking the surface: a gold flash and ripples, then the dark water
          clears as the About section arrives. */}
      {diving && createPortal(
        <motion.div aria-hidden style={{ opacity: surface }} className="pointer-events-none fixed inset-0 z-40">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,rgba(255,248,230,0.95),rgba(230,194,122,0.85)_18%,rgba(213,168,75,0.6)_38%,rgba(140,106,60,0.45)_60%,rgba(11,11,13,0.9)_100%)]" />
          {[0, 1, 2].map((k) => (
            <motion.div
              key={k}
              style={{ scale: ringScales[k], opacity: ringFade }}
              className="absolute left-1/2 top-[60%] h-[40vmin] w-[40vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#fff6dc] shadow-[0_0_50px_rgba(213,168,75,0.9),inset_0_0_30px_rgba(213,168,75,0.6)]"
            />
          ))}
        </motion.div>,
        document.body
      )}
    </section>
  );
}
