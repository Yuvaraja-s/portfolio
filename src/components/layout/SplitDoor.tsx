import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useEntered } from "../../lib/intro";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const ease = [0.76, 0, 0.24, 1] as const;

/**
 * After boarding, the page is revealed by two halves sliding apart, "Y" on
 * the left and "S" on the right, with a ruby seam down the middle. It sits
 * just under the boarding pass, so it shows as that pass fades away.
 */
export default function SplitDoor() {
  const entered = useEntered();
  const reduced = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!entered) return;
    const id = window.setTimeout(() => setOpen(true), reduced ? 0 : 1050);
    return () => window.clearTimeout(id);
  }, [entered, reduced]);

  if (reduced) return null;
  const half = "absolute inset-y-0 flex w-1/2 items-center overflow-hidden bg-[#0b0c0f]";
  const letter = "font-hero text-[clamp(7rem,30vw,22rem)] leading-none text-paper";

  return (
    <AnimatePresence>
      {!open && (
        <motion.div key="door" aria-hidden className="pointer-events-none fixed inset-0 z-[190]">
          <motion.div className={`${half} left-0 justify-end pr-[2vw]`} exit={{ x: "-100%", transition: { duration: 1.1, ease } }}>
            <span className={letter}>Y</span>
          </motion.div>
          <motion.div className={`${half} right-0 justify-start pl-[2vw]`} exit={{ x: "100%", transition: { duration: 1.1, ease } }}>
            <span className={`${letter} accent-word`}>S</span>
          </motion.div>
          <motion.span
            className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-web-gold to-transparent"
            exit={{ scaleY: 0, opacity: 0, transition: { duration: 0.4 } }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
