import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { audio } from "../../lib/audio";
import { intro, useWorldReady } from "../../lib/intro";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

type Line = { cmd: string; out?: string };

const BOOT: Line[] = [
  { cmd: "ssh guest@yuvaraja.dev", out: "connected · welcome, guest" },
  { cmd: "mount /stack --mern --web3 --ai", out: "6 layers mounted" },
  { cmd: "redis-cli ping", out: "PONG" },
  { cmd: "solc --verify contracts/Staking.sol", out: "0 errors" },
  { cmd: "npm run test:e2e", out: "playwright · all passing" },
  { cmd: "three --compile-shaders world.glsl", out: "" }, // waits for the real 3D world
  { cmd: "summon --guide yuvaraja", out: "guide online" },
];
const SHADER_LINE = 5;
const CHAR_MS = 14;

/**
 * Terminal boot loader. Types a short boot log (one line genuinely waits for
 * the WebGL world), then asks how to enter: with sound or muted. Entering
 * zooms the camera through the terminal screen into the site.
 */
export default function Preloader() {
  const reduced = usePrefersReducedMotion();
  const worldReady = useWorldReady();
  const [visible, setVisible] = useState(true);
  const [line, setLine] = useState(0);
  const [chars, setChars] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  const [withSound, setWithSound] = useState(true);
  const enterRef = useRef<HTMLButtonElement>(null);

  const booted = line >= BOOT.length;
  const progress = Math.round((Math.min(line, BOOT.length) / BOOT.length) * 100);

  useEffect(() => {
    document.documentElement.classList.add("booting");
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setFontsReady(true));
    // Never let a slow GPU keep anyone out.
    const id = window.setTimeout(() => intro.markWorldReady(), 9000);
    return () => window.clearTimeout(id);
  }, []);

  // Typewriter, one command at a time.
  useEffect(() => {
    if (!fontsReady || booted) return;
    const cmd = BOOT[line].cmd;
    if (chars < cmd.length) {
      const id = window.setTimeout(() => setChars((c) => c + 1), reduced ? 0 : CHAR_MS);
      return () => window.clearTimeout(id);
    }
    if (line === SHADER_LINE && !worldReady) return; // hold here until WebGL has drawn
    const id = window.setTimeout(
      () => {
        setLine((l) => l + 1);
        setChars(0);
      },
      reduced ? 0 : 160
    );
    return () => window.clearTimeout(id);
  }, [fontsReady, line, chars, booted, worldReady, reduced]);

  useEffect(() => {
    if (booted) enterRef.current?.focus({ preventScroll: true });
  }, [booted]);

  const enter = (sound: boolean) => {
    if (!booted) return;
    if (sound) {
      audio.enable();
      audio.boot();
    }
    setVisible(false);
    document.documentElement.classList.remove("booting");
    // Let the zoom-through play before the hero starts its intro.
    window.setTimeout(() => intro.markEntered(), reduced ? 0 : 650);
  };

  useEffect(() => {
    if (!booted || !visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") enter(false);
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Tab") return;
      else if (e.key === "m" || e.key === "M") enter(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="boot"
          className="fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-ink-950 px-4 [perspective:900px]"
          exit={{ opacity: 0, transition: { duration: 0.5, delay: 0.45 } }}
        >
          <div className="boot-grid pointer-events-none absolute inset-0" aria-hidden />

          <motion.div
            role="dialog"
            aria-label="Loading portfolio"
            initial={{ opacity: 0, rotateX: 18, y: 30, scale: 0.94 }}
            animate={{ opacity: 1, rotateX: 6, y: 0, scale: 1 }}
            exit={{ scale: 9, rotateX: 0, opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: 0.9, ease: [0.7, 0, 0.84, 0] }}
            className="boot-screen relative w-full max-w-[640px] overflow-hidden rounded-xl border border-web-cyan/25 bg-[#03060c]/95 shadow-[0_0_80px_-10px_rgba(77,227,255,0.35),0_40px_120px_-30px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-web-red" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              <span className="ml-3 font-mono text-[11px] text-paper/60">guest@yuvaraja: ~/portfolio</span>
              <span className="ml-auto font-mono text-[11px] text-web-cyan">{progress}%</span>
            </div>

            <div className="min-h-[300px] p-4 font-mono text-[12px] leading-relaxed sm:p-5 sm:text-[13px]" aria-live="polite">
              {BOOT.slice(0, Math.min(line + 1, BOOT.length)).map((l, i) => {
                const typing = i === line;
                const waiting = typing && i === SHADER_LINE && chars >= l.cmd.length && !worldReady;
                return (
                  <div key={l.cmd}>
                    <p className="text-paper/90">
                      <span className="text-web-red">❯</span> {typing ? l.cmd.slice(0, chars) : l.cmd}
                      {typing && !waiting && <span className="boot-caret" />}
                    </p>
                    {waiting && <p className="pl-4 text-amber-300/90">compiling shaders… waiting for GPU</p>}
                    {!typing && (
                      <p className="pl-4 text-paper/55">
                        <span className="text-emerald-400">✔</span> {l.out || "world rendered"}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="mt-3 flex items-center gap-2 text-paper/45">
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.span
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-web-red via-web-cyan to-web-blue"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </span>
              </div>

              {booted && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                  <p className="text-paper/90">
                    <span className="text-web-red">❯</span> launch portfolio --mode=3d
                    <span className="boot-caret" />
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      ref={enterRef}
                      type="button"
                      onClick={() => enter(withSound)}
                      onFocus={() => setWithSound(true)}
                      onMouseEnter={() => setWithSound(true)}
                      className="flex items-center gap-2 rounded-md border border-web-cyan/60 bg-web-cyan/10 px-4 py-2 text-web-cyan transition-colors hover:bg-web-cyan/20"
                    >
                      <Volume2 size={14} /> Enter with sound <span className="text-paper/40">⏎</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => enter(false)}
                      onFocus={() => setWithSound(false)}
                      onMouseEnter={() => setWithSound(false)}
                      className="flex items-center gap-2 rounded-md border border-white/15 px-4 py-2 text-paper/70 transition-colors hover:border-white/40 hover:text-paper"
                    >
                      <VolumeX size={14} /> Enter muted <span className="text-paper/40">esc</span>
                    </button>
                  </div>
                  <p className="mt-3 text-[11px] text-paper/40">Sound: ambient music, effects and a narrated tour. Toggle anytime.</p>
                </motion.div>
              )}
            </div>

            <div className="boot-scanlines pointer-events-none absolute inset-0" aria-hidden />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
