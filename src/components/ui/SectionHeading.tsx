import { motion, Variants } from "framer-motion";

type Props = {
  index: string;
  kicker: string;
  title: string;
  /** Word(s) set in italic serif after the title. */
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

/** Large editorial heading; each word rises out of a mask like a title card. */
export default function SectionHeading({ index, kicker, title, accent, description, align = "left" }: Props) {
  const words = title.split(" ");
  const centered = align === "center";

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
          className="eyebrow-tag"
        >
          <span className="text-web-red">({index})</span> {kicker}
        </motion.span>
        <motion.h2
          variants={container}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="mt-4 font-display text-[clamp(2.6rem,8vw,6.5rem)] font-bold leading-[0.9] tracking-[-0.045em] text-paper [perspective:800px]"
        >
          {words.map((w, i) => (
            <span key={i} className="mr-[0.22em] inline-block overflow-hidden pb-[0.08em] align-bottom">
              <motion.span variants={word} className="inline-block origin-bottom">
                {w}
              </motion.span>
            </span>
          ))}
          {accent && (
            <span className="inline-block overflow-hidden pb-[0.12em] align-bottom">
              <motion.span
                variants={word}
                className="inline-block origin-bottom font-serif font-normal italic tracking-[-0.02em] text-accent-grad"
              >
                {accent}
              </motion.span>
            </span>
          )}
        </motion.h2>
      </div>
      {description && (
        <motion.p
          initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className={`text-balance text-sm leading-relaxed text-paper/80 sm:text-base ${centered ? "max-w-xl" : ""}`}
        >
          {description}
        </motion.p>
      )}
    </div>
  );
}
