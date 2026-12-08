import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { world } from "../../lib/world";
import { audio } from "../../lib/audio";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

/** Things that keep their own clicks; the shockwave only fires on empty space (and the hero name). */
const INTERACTIVE =
  "a, button, input, select, textarea, label, [role=button], [role=dialog], [data-tour], .glass, .glow-card, .tilt-host";
const FREE = '[data-tour="hero-name"]';

type Ring = { id: number; x: number; y: number };

/**
 * Click (or tap) empty space: a flash and two rings burst from the point,
 * and a ring of force runs through the 3D star field (see Starfield).
 */
export default function ShockRings() {
  const reduced = usePrefersReducedMotion();
  const [rings, setRings] = useState<Ring[]>([]);

  useEffect(() => {
    const html = document.documentElement;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || html.classList.contains("touring") || html.classList.contains("booting")) return;
      if (window.getSelection()?.toString()) return; // they were selecting text
      const hit = (e.target as HTMLElement | null)?.closest?.(INTERACTIVE);
      if (hit && !hit.matches(FREE)) return;
      world.shock = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
        at: performance.now(),
      };
      audio.whoosh();
      if (reduced) return;
      const ring = { id: performance.now(), x: e.clientX, y: e.clientY };
      setRings((r) => [...r.slice(-3), ring]);
      window.setTimeout(() => setRings((r) => r.filter((x) => x.id !== ring.id)), 1300);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [reduced]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
      <AnimatePresence>
        {rings.map((r) => (
          <div key={r.id} className="absolute" style={{ left: r.x, top: r.y }}>
            <motion.span
              className="absolute -left-10 -top-10 h-20 w-20 rounded-full mix-blend-screen [background:radial-gradient(circle,rgba(255,255,255,0.95),rgba(224,33,63,0.6)_35%,transparent_70%)]"
              initial={{ scale: 0.2, opacity: 1 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            />
            <motion.span
              className="absolute -left-[150px] -top-[150px] h-[300px] w-[300px] rounded-full border-[3px] border-web-gold shadow-[0_0_30px_rgba(224,33,63,0.7),inset_0_0_30px_rgba(224,33,63,0.4)]"
              initial={{ scale: 0.05, opacity: 1 }}
              animate={{ scale: 2.4, opacity: [1, 1, 0] }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], opacity: { duration: 1.1, times: [0, 0.45, 1] } }}
            />
            <motion.span
              className="absolute -left-[150px] -top-[150px] h-[300px] w-[300px] rounded-full border border-web-platinum/80"
              initial={{ scale: 0.05, opacity: 0.9 }}
              animate={{ scale: 1.6, opacity: 0 }}
              transition={{ duration: 1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
