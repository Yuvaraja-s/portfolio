import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { audio } from "../../lib/audio";
import { intro, useWorldReady } from "../../lib/intro";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { profile } from "../../data/resume";

/** Never keep anyone out: enter is offered after this long even if WebGL is slow. */
const CAP_MS = 9000;

/**
 * The opening screen: the name, the line to remember and a thin line that
 * fills while the world loads. Then two ways in, with sound or muted.
 */
export default function Loader() {
  const reduced = usePrefersReducedMotion();
  const worldReady = useWorldReady();
  const [visible, setVisible] = useState(true);
  const [fontsReady, setFontsReady] = useState(false);
  const enterRef = useRef<HTMLButtonElement>(null);
  const ready = worldReady && fontsReady;

  useEffect(() => {
    document.documentElement.classList.add("booting");
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setFontsReady(true));
    const id = window.setTimeout(() => intro.markWorldReady(), CAP_MS);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (ready) enterRef.current?.focus({ preventScroll: true });
  }, [ready]);

  const enter = (sound: boolean) => {
    if (!ready || !visible) return;
    if (sound) {
      audio.enable();
      audio.boot();
    }
    setVisible(false);
    document.documentElement.classList.remove("booting");
    window.setTimeout(() => intro.markEntered(), reduced ? 0 : 350);
  };

  useEffect(() => {
    if (!ready || !visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "m" || e.key === "M") enter(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="loader"
          role="dialog"
          aria-label="Loading portfolio"
          className="fixed inset-0 z-[200] flex items-center justify-center bg-ink-950 px-6"
          exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.55, ease: [0.65, 0, 0.35, 1] } }}
        >
          <div className="w-full max-w-md text-center">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="font-hero text-3xl text-paper sm:text-4xl"
            >
              {profile.name}
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="mt-3 text-sm text-mist sm:text-base"
            >
              Full stack developer who builds end to end.
            </motion.p>

            <div className="mx-auto mt-10 h-px w-48 overflow-hidden bg-ink-700" aria-hidden>
              <motion.div
                className="h-full origin-left bg-web-champagne"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: ready ? 1 : 0.7 }}
                transition={{ duration: ready ? 0.4 : reduced ? 0 : 6, ease: ready ? "easeOut" : [0.1, 0.6, 0.3, 1] }}
              />
            </div>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-mist" aria-live="polite">
              {ready ? "Ready" : "Loading the world"}
            </p>

            <motion.div
              initial={false}
              animate={{ opacity: ready ? 1 : 0, y: ready ? 0 : 8 }}
              transition={{ duration: 0.45 }}
              className={`mt-8 flex flex-wrap items-center justify-center gap-3 ${ready ? "" : "pointer-events-none"}`}
              aria-hidden={!ready}
            >
              <button ref={enterRef} type="button" onClick={() => enter(true)} disabled={!ready} className="btn-primary">
                <Volume2 size={15} /> Enter with sound
              </button>
              <button type="button" onClick={() => enter(false)} disabled={!ready} className="btn-ghost">
                <VolumeX size={15} /> Enter muted <span className="font-mono text-[10px] text-mist">esc</span>
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
