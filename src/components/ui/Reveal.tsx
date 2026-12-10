import { ReactNode } from "react";
import { motion } from "framer-motion";

type Props = {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** "rise": a short fade and lift. "wipe": cinematic clip-path reveal. "swing": 3D door swing. */
  variant?: "rise" | "wipe" | "swing";
};

const variants = {
  rise: {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0 },
  },
  wipe: {
    hidden: { opacity: 0, clipPath: "inset(18% 8% 18% 8% round 28px)", scale: 1.04 },
    visible: {
      opacity: 1,
      clipPath: "inset(0% 0% 0% 0% round 28px)",
      scale: 1,
      transitionEnd: { clipPath: "none" },
    },
  },
  swing: {
    hidden: { opacity: 0, rotateY: -28, x: 40 },
    visible: { opacity: 1, rotateY: 0, x: 0 },
  },
};

/** Cinematic on-scroll entrance shared by every section. */
export default function Reveal({ children, className = "", delay = 0, variant = "rise" }: Props) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-90px" }}
      variants={variants[variant]}
      transition={{ duration: 1, delay, ease: [0.16, 1, 0.3, 1] }}
      style={variant === "swing" ? { transformPerspective: 1400, transformOrigin: "left center" } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}
