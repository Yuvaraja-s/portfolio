import { AnimatePresence, motion } from "framer-motion";
import type { Gesture } from "../../lib/tour";
import type { AvatarMode } from "./AvatarStage";

const BASE = import.meta.env.BASE_URL;
const GUIDE_SRC = `${BASE}guide.png`;

type Props = { mode: AvatarMode; gesture: Gesture; speaking: boolean; still?: boolean };

/** Pose per state: lean, tilt and lift applied to the cut-out. */
function pose(mode: AvatarMode, gesture: Gesture) {
  if (mode === "travel") return { x: -14, y: 6, rotate: -5, rotateY: 18, scale: 0.94 };
  if (mode === "done" || gesture === "celebrate") return { x: 0, y: -6, rotate: 0, rotateY: 0, scale: 1.03 };
  if (gesture === "point") return { x: 6, y: 0, rotate: 4, rotateY: -12, scale: 1 };
  if (gesture === "think") return { x: 0, y: 0, rotate: -3.5, rotateY: 8, scale: 1 };
  if (gesture === "wave") return { x: 0, y: 0, rotate: 2, rotateY: 0, scale: 1 };
  return { x: 0, y: 0, rotate: 0, rotateY: -4, scale: 1 };
}

/** Animated equaliser bars shown while the guide is talking. */
function VoiceBars() {
  return (
    <span className="flex h-3.5 items-end gap-[3px]">
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-web-cyan"
          animate={{ height: ["30%", "100%", "45%", "85%", "30%"] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

/**
 * The tour guide as the real person: a background-removed cut-out of the
 * profile photo, standing in a glowing portal. It leans in while travelling,
 * tilts toward the speech bubble when pointing, bobs gently while talking,
 * and waves or celebrates with small overlay effects.
 */
export default function PhotoGuide({ mode, gesture, speaking, still = false }: Props) {
  const p = pose(mode, gesture);
  const talking = speaking && mode !== "travel";
  const celebrating = mode === "done" || gesture === "celebrate";

  return (
    <div className="relative h-full w-full [perspective:700px]">
      {/* portal: glow disc and ring the bust stands in */}
      <div className="absolute inset-x-[4%] bottom-0 aspect-square">
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 50% 60%, rgba(77,227,255,0.35), rgba(31,111,255,0.18) 45%, rgba(228,18,58,0.12) 65%, transparent 72%)",
          }}
          animate={still ? undefined : { scale: [1, 1.05, 1], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute inset-[8%] rounded-full border border-web-cyan/40"
          style={{ boxShadow: "0 0 30px rgba(77,227,255,0.25), inset 0 0 30px rgba(228,18,58,0.2)" }}
          animate={still ? undefined : { rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        >
          <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-web-cyan shadow-[0_0_12px_#4de3ff]" />
        </motion.div>
      </div>

      {/* the person */}
      <motion.div
        className="absolute inset-0 origin-bottom"
        initial={still ? false : { y: 60, opacity: 0, scale: 0.9 }}
        animate={{ ...p, opacity: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 16, mass: 0.8 }}
      >
        <motion.img
          src={GUIDE_SRC}
          alt=""
          draggable={false}
          className="absolute bottom-0 left-[4%] w-[92%] max-w-none select-none"
          style={{
            filter:
              "drop-shadow(0 0 1px rgba(77,227,255,0.7)) drop-shadow(-6px 0 14px rgba(228,18,58,0.28)) drop-shadow(6px 0 14px rgba(77,227,255,0.28))",
          }}
          animate={
            still
              ? undefined
              : talking
                ? { y: [0, -3, 0, -1.5, 0], rotate: [0, 0.8, -0.6, 0.4, 0] }
                : celebrating
                  ? { y: [0, -10, 0] }
                  : { y: [0, -2, 0], scale: [1, 1.012, 1] }
          }
          transition={{
            duration: talking ? 1.4 : celebrating ? 0.55 : 3.6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        {/* travel streaks */}
        <AnimatePresence>
          {mode === "travel" && !still && (
            <motion.div
              className="pointer-events-none absolute inset-y-[20%] -left-6 w-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="absolute h-[2px] rounded-full bg-gradient-to-r from-transparent to-web-cyan"
                  style={{ top: `${25 + i * 25}%`, width: 40 - i * 8 }}
                  animate={{ x: [10, -30], opacity: [0, 1, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* gesture accents */}
      <AnimatePresence mode="wait">
        {gesture === "wave" && mode !== "travel" && (
          <motion.span
            key="wave"
            className="absolute right-[2%] top-[22%] origin-[70%_90%] text-2xl sm:text-4xl"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1, rotate: still ? 0 : [0, 18, -8, 18, -4, 0] }}
            exit={{ opacity: 0, scale: 0.4 }}
            transition={{ rotate: { duration: 1.4, repeat: Infinity, repeatDelay: 0.6 } }}
          >
            👋
          </motion.span>
        )}
        {celebrating && (
          <motion.div key="party" className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {["#e4123a", "#4de3ff", "#d4a64a", "#2fd38a", "#a35bff", "#1f6fff"].map((c, i) => (
              <motion.span
                key={c}
                className="absolute h-2 w-2 rounded-sm"
                style={{ background: c, left: `${12 + i * 15}%`, top: "30%" }}
                animate={still ? undefined : { y: [-10, -70 - (i % 3) * 20], x: [(i - 2.5) * 4, (i - 2.5) * 14], rotate: [0, 240], opacity: [1, 0] }}
                transition={{ duration: 1.3, repeat: Infinity, delay: i * 0.15, ease: "easeOut" }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* speaking indicator */}
      <AnimatePresence>
        {talking && (
          <motion.span
            className="glass-soft absolute bottom-[6%] right-[4%] flex items-center rounded-full px-2 py-1.5"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
          >
            <VoiceBars />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
