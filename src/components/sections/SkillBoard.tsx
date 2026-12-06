import { motion, type Variants } from "framer-motion";
import { Boxes } from "lucide-react";
import type { StackLayer } from "../../data/resume";

const board: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.12 } },
};

const row: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.035 } },
};

/** Each skill turns over like a split-flap tile on a departures board. */
const tile: Variants = {
  hidden: { rotateX: -90, opacity: 0 },
  shown: { rotateX: 0, opacity: 1, transition: { type: "spring", stiffness: 260, damping: 20 } },
};

type Props = {
  layers: StackLayer[];
  /** Starts the interactive 3D machine. */
  onLoad: () => void;
};

/**
 * The stack as a departures board: one row per layer, top of the stack first,
 * its skills flipping in as the board scrolls into view. The light stand-in
 * for the 3D Stack Lab on phones, where a second WebGL engine is too heavy
 * to start without being asked.
 */
export default function SkillBoard({ layers, onLoad }: Props) {
  return (
    <div className="flex flex-col gap-5 p-5">
      <motion.ol
        variants={board}
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, margin: "-60px" }}
        className="flex flex-col gap-4"
      >
        {[...layers].reverse().map((layer) => (
          <motion.li key={layer.key} variants={row} className="border-l-2 pl-3" style={{ borderColor: layer.color }}>
            <p className="font-display text-[15px] font-semibold leading-tight text-paper">{layer.label}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 [perspective:500px]">
              {layer.skills.map((skill) => (
                <motion.span
                  key={skill}
                  variants={tile}
                  className="origin-top rounded-md border border-white/10 bg-black/40 px-2 py-1 font-mono text-[11px] text-paper"
                >
                  {skill}
                </motion.span>
              ))}
            </div>
          </motion.li>
        ))}
      </motion.ol>

      <button
        type="button"
        onClick={onLoad}
        className="flex items-center justify-center gap-2 rounded-full border border-web-yellow/50 bg-web-yellow/10 px-5 py-3 font-display text-sm font-semibold text-paper"
      >
        <Boxes size={16} className="text-web-yellow" />
        Load the 3D machine
      </button>
    </div>
  );
}
