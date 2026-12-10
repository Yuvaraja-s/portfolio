import { motion } from "framer-motion";
import type { SectionId } from "../../lib/world";
import { useWorldChoice } from "../../lib/experience";
import { chapterReadout } from "../../worlds/chapters";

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
 * A chapter's heading: the world's small readout line (in the Dive, the
 * depth), one calm title line and a single caption. Rises in once.
 */
export default function ChapterHeading({ id, title, caption, align = "left" }: Props) {
  const world = useWorldChoice();
  const centered = align === "center";

  return (
    <motion.header {...rise} className={`mb-12 sm:mb-16 ${centered ? "mx-auto max-w-2xl text-center" : "max-w-3xl"}`}>
      <p data-chapter-readout className="font-mono text-[11px] uppercase tracking-[0.24em] text-web-champagne">
        {chapterReadout(id, world)}
      </p>
      <h2 className="mt-4 text-balance font-display text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] text-paper">{title}</h2>
      {caption && <p className="mt-4 text-balance text-base leading-relaxed text-mist">{caption}</p>}
    </motion.header>
  );
}
