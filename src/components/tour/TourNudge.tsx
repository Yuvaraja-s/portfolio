import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { tour } from "../../lib/tour";

/** Small floating pill inviting first-time visitors to take the tour. */
export default function TourNudge() {
  const [show, setShow] = useState(false);
  const [scrolledAway, setScrolledAway] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setShow(true), 4500);
    // Only invite from the hero; once the visitor is reading, get out of the way.
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.8) setScrolledAway(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  if (scrolledAway) return null;
  if (!show) return null;
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      onClick={() => tour.start()}
      className="glass fixed bottom-5 left-5 z-[120] hidden items-center gap-3 !rounded-full py-2 pl-2 pr-5 text-left sm:flex"
    >
      <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-web-champagne">
        <span className="absolute inset-0 animate-ping rounded-full bg-web-gold/40" />
        <Play size={15} className="relative fill-ink-950 text-ink-950" />
      </span>
      <span>
        <span className="block text-sm font-semibold leading-tight">Take the guided tour</span>
        <span className="block font-mono text-[10px] uppercase tracking-widest text-mist">Fly through · 3D</span>
      </span>
    </motion.button>
  );
}
