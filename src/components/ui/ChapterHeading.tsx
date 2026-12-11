import { motion } from "framer-motion";
import type { SectionId } from "../../lib/world";

type Props = {
  id: SectionId;
  title: string;
  caption?: string;
  align?: "left" | "center";
};

const rise = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
};

/**
 * A section's heading: one calm title line and a single caption. Rises in once.
 */
export default function ChapterHeading({ id, title, caption, align = "left" }: Props) {
  const centered = align === "center";

  return (
    <motion.header {...rise} data-heading={id} className={`mb-12 sm:mb-16 ${centered ? "mx-auto max-w-2xl text-center" : "max-w-3xl"}`}>
      <h2 className=" text-balance font-display text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] text-paper">{title}</h2>
      {caption && <p className="mt-4 text-balance text-base leading-relaxed text-mist">{caption}</p>}
    </motion.header>
  );
}
