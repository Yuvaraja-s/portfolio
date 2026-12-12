import { Pause, Play } from "lucide-react";
import { motion, useMotion } from "../../lib/motion";

/** Pauses or plays the moving chapter pictures (remembered between visits). */
export default function MotionToggle() {
  const { paused } = useMotion();
  return (
    <button
      type="button"
      onClick={() => motion.toggle()}
      aria-pressed={paused}
      aria-label={paused ? "Play motion" : "Pause motion"}
      title={paused ? "Play motion" : "Pause motion"}
      className="hit inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/5 text-paper/80 transition-colors hover:border-web-champagne"
    >
      {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
    </button>
  );
}
