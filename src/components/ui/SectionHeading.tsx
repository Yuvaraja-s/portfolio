import { useEffect } from "react";
import { motion, Variants } from "framer-motion";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

type Props = {
  index: string;
  kicker: string;
  title: string;
  /** Last word(s) of the title. */
  accent?: string;
  description?: string;
  align?: "left" | "center";
};

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

const word: Variants = {
  hidden: { y: "105%", rotateX: -70, opacity: 0 },
  visible: {
    y: "0%",
    rotateX: 0,
    opacity: 1,
    transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
  },
};

/**
 * One pointer listener for every heading: --sx / --sy on the root steer which
 * way the headings' extruded depth leans, as if looking round the letters.
 */
let pointerBound = false;
function bindHeadingDepth() {
  if (pointerBound || typeof window === "undefined" || !window.matchMedia("(hover: hover)").matches) return;
  pointerBound = true;
  const root = document.documentElement;
  let raf = 0;
  let px = 0.5;
  let py = 0.5;
  window.addEventListener(
    "pointermove",
    (e) => {
      px = e.clientX / window.innerWidth;
      py = e.clientY / window.innerHeight;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty("--sx", (1.3 - px * 1.4).toFixed(3));
        root.style.setProperty("--sy", (1.25 - py * 0.8).toFixed(3));
      });
    },
    { passive: true }
  );
}

const lift = { y: "-0.08em", rotateX: 20, transition: { type: "spring" as const, stiffness: 400, damping: 14 } };

/** Large editorial heading; each word rises out of a mask like a title card. */
export default function SectionHeading({ index, kicker, title, accent, description, align = "left" }: Props) {
  // The accent word(s) close the title in ruby with a glow.
  const plain = title.split(" ");
  const words = [...plain, ...(accent ? accent.split(" ") : [])];
  const centered = align === "center";
  const reduced = usePrefersReducedMotion();
  useEffect(bindHeadingDepth, []);

  return (
    <div
      className={`mb-14 grid gap-6 sm:mb-20 ${
        centered ? "justify-items-center text-center" : "md:grid-cols-[1fr_minmax(0,20rem)] md:items-end"
      }`}
    >
      <div>
        <motion.span
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
          className="kicker"
        >
          <span className="text-paper">{index}</span> {kicker}
        </motion.span>
        <motion.h2
          variants={container}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="section-3d mt-4 font-display text-[clamp(3rem,11vw,8rem)] leading-[0.88] tracking-[0.01em] text-paper [perspective:800px]"
        >
          {words.map((w, i) => (
            <span
              key={i}
              className="-mb-[0.06em] -mt-[0.12em] mr-[0.1em] inline-block overflow-hidden pb-[0.14em] pr-[0.12em] pt-[0.12em] align-bottom"
            >
              <motion.span
                variants={word}
                whileHover={reduced ? undefined : lift}
                className={`inline-block origin-bottom ${i >= plain.length ? "accent-word" : ""}`}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </motion.h2>
      </div>
      {description && (
        <motion.p
          initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className={`text-balance text-sm leading-relaxed text-mist sm:text-base ${centered ? "max-w-xl" : ""}`}
        >
          {description}
        </motion.p>
      )}
    </div>
  );
}
