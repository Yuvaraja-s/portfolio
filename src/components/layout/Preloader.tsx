import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export default function Preloader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    const minDelay = new Promise((resolve) => setTimeout(resolve, 900));

    Promise.all([fontsReady, minDelay]).then(() => {
      setVisible(false);
      document.body.style.overflow = "";
    });

    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 bg-ink-950"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <div className="relative flex h-20 w-20 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-web-red/30" />
            <span className="absolute inset-0 animate-radar-sweep rounded-full border-t-2 border-web-cyan" />
            <span className="h-3 w-3 rounded-full bg-web-red shadow-glow-sm" />
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.4em] text-paper/60">
            Initializing Portfolio
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
