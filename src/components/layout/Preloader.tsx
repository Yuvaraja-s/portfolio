import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plane, Volume2, VolumeX } from "lucide-react";
import { audio } from "../../lib/audio";
import { intro, useWorldReady } from "../../lib/intro";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { profile } from "../../data/resume";

/** Check-in steps; the "charting" one genuinely waits for the 3D world to draw. */
const STEPS = ["CHECKING IN", "LOADING MAP", "CHARTING ROUTE", "STAMPING PASSPORT", "NOW BOARDING"];
const WORLD_STEP = 2;
const STEP_MS = 620;
const VIA = ["DXB", "CDG", "LHR", "JFK", "SFO", "HND", "SIN"];

/** One departure-board character: flips over when it changes. */
function Flap({ ch, delay }: { ch: string; delay: number }) {
  return (
    <span className="flap" style={{ animationDelay: `${delay}ms` }} key={ch}>
      {ch === " " ? " " : ch}
    </span>
  );
}

function SplitFlap({ text, width }: { text: string; width: number }) {
  const padded = text.padEnd(width, " ").slice(0, width);
  return (
    <span className="inline-flex gap-[2px]" aria-label={text}>
      {padded.split("").map((c, i) => (
        <Flap key={`${i}-${c}`} ch={c} delay={i * 28} />
      ))}
    </span>
  );
}

/** A barcode drawn from a string, so it's always the same for the same pass. */
function Barcode({ seed }: { seed: string }) {
  const bars = useMemo(() => {
    let h = 2166136261;
    const out: number[] = [];
    for (let i = 0; i < 46; i++) {
      h ^= seed.charCodeAt(i % seed.length) + i;
      h = Math.imul(h, 16777619) >>> 0;
      out.push(1 + (h % 3));
    }
    return out;
  }, [seed]);
  let x = 0;
  return (
    <svg viewBox="0 0 140 40" className="h-10 w-full" aria-hidden preserveAspectRatio="none">
      {bars.map((w, i) => {
        const r = (
          <rect key={i} x={x} y={0} width={w} height={40} fill={i % 2 ? "transparent" : "currentColor"} />
        );
        x += w + 0.6;
        return r;
      })}
    </svg>
  );
}

function Field({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <p className="font-mono text-[9px] tracking-[0.25em] text-paper/45">{label}</p>
      <p className={`mt-0.5 font-display text-sm font-semibold tracking-wide sm:text-base ${accent ? "text-web-red" : "text-paper"}`}>
        {value}
      </p>
    </div>
  );
}

/**
 * Boarding-pass loader. Check-in steps tick over on a split-flap line while
 * a plane flies the route (one step waits for the WebGL world), then the
 * pass is stamped CLEARED and the visitor boards with sound or muted. On
 * boarding the stub tears off and the pass lifts away into the site.
 */
export default function Preloader() {
  const reduced = usePrefersReducedMotion();
  const worldReady = useWorldReady();
  const [visible, setVisible] = useState(true);
  const [step, setStep] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  const [withSound, setWithSound] = useState(true);
  const enterRef = useRef<HTMLButtonElement>(null);

  const cleared = step >= STEPS.length - 1;
  const progress = Math.min(1, step / (STEPS.length - 1));
  const now = useMemo(() => new Date(), []);
  const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }).toUpperCase();
  const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const name = profile.name.toUpperCase();

  useEffect(() => {
    document.documentElement.classList.add("booting");
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setFontsReady(true));
    // Never let a slow GPU keep anyone out.
    const id = window.setTimeout(() => intro.markWorldReady(), 9000);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!fontsReady || cleared) return;
    if (step === WORLD_STEP && !worldReady) return; // hold until WebGL has drawn
    const id = window.setTimeout(() => setStep((s) => s + 1), reduced ? 0 : STEP_MS);
    return () => window.clearTimeout(id);
  }, [fontsReady, step, cleared, worldReady, reduced]);

  useEffect(() => {
    if (cleared) enterRef.current?.focus({ preventScroll: true });
  }, [cleared]);

  const enter = (sound: boolean) => {
    if (!cleared) return;
    if (sound) {
      audio.enable();
      audio.boot();
    }
    setVisible(false);
    document.documentElement.classList.remove("booting");
    // Let the pass fly off before the hero starts its intro.
    window.setTimeout(() => intro.markEntered(), reduced ? 0 : 700);
  };

  useEffect(() => {
    if (!cleared || !visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "m" || e.key === "M") enter(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const ease = [0.65, 0, 0.35, 1] as const;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="boarding"
          className="boarding fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-ink-950 px-4"
          exit={{ opacity: 0, transition: { duration: 0.5, delay: 0.55 } }}
        >
          {/* Night-map backdrop: faint graticule, drifting stars, the route arc. */}
          <div className="boarding-sky pointer-events-none absolute inset-0" aria-hidden />
          <svg className="pointer-events-none absolute inset-x-0 top-[12%] mx-auto h-40 w-[min(1100px,96vw)] opacity-60" viewBox="0 0 1000 160" aria-hidden>
            <path d="M20 140 Q 500 -60 980 140" fill="none" stroke="rgba(89,213,194,0.35)" strokeWidth="1.5" strokeDasharray="2 9" />
          </svg>

          <div
            role="dialog"
            aria-label="Loading portfolio"
            className="relative flex w-full max-w-[860px] flex-col drop-shadow-[0_40px_80px_rgba(0,0,0,0.8)] sm:flex-row"
          >
            {/* Main pass */}
            <motion.div
              initial={{ opacity: 0, y: 40, rotateX: 25 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ y: -80, scale: 1.08, opacity: 0, filter: "blur(4px)", transition: { duration: 0.7, ease } }}
              transition={{ duration: 0.8, ease }}
              className="pass relative flex-1 overflow-hidden rounded-t-3xl p-6 sm:rounded-l-3xl sm:rounded-tr-none sm:p-8"
            >
              <div className="pass-sheen pointer-events-none absolute inset-0" aria-hidden />
              <div className="relative flex items-center justify-between">
                <p className="font-mono text-[10px] tracking-[0.35em] text-web-red">✦ BOARDING PASS ✦</p>
                <p className="hidden font-mono text-[10px] tracking-[0.25em] text-paper/50 sm:block">YS AIRWAYS · ROUND THE WORLD</p>
              </div>

              <div className="relative mt-5">
                <p className="font-mono text-[9px] tracking-[0.25em] text-paper/45">PASSENGER</p>
                <p className="font-display text-xl font-bold tracking-wide text-paper sm:text-2xl">{name}</p>
              </div>

              {/* The route: the plane flies it as the site loads. */}
              <div className="relative mt-6 flex items-end gap-4">
                <div>
                  <p className="font-display text-5xl font-bold leading-none text-paper sm:text-6xl">YOU</p>
                  <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-paper/50">VISITOR</p>
                </div>
                <div className="relative mb-6 h-8 flex-1">
                  <div className="absolute inset-x-0 top-1/2 border-t-2 border-dotted border-web-red/40" />
                  <motion.div
                    className="absolute inset-y-0 left-0 top-1/2 border-t-2 border-web-red"
                    animate={{ width: `${progress * 100}%` }}
                    transition={{ duration: reduced ? 0 : 0.6, ease }}
                  />
                  <motion.span
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-web-red"
                    animate={{ left: `${progress * 100}%` }}
                    transition={{ duration: reduced ? 0 : 0.6, ease }}
                  >
                    <Plane size={22} className="rotate-45 drop-shadow-[0_0_8px_rgba(89,213,194,0.8)]" fill="currentColor" />
                  </motion.span>
                  <p className="absolute inset-x-0 top-full mt-1 hidden whitespace-nowrap text-center font-mono text-[9px] tracking-[0.2em] text-paper/40 sm:block">
                    VIA {VIA.join(" · ")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-5xl font-bold leading-none text-web-red sm:text-6xl">YUV</p>
                  <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-paper/50">YUVARAJA · PORTFOLIO</p>
                </div>
              </div>

              <div className="relative mt-7 grid grid-cols-3 gap-4 sm:grid-cols-5">
                <Field label="FLIGHT" value="YS 001" />
                <Field label="GATE" value="3D" accent />
                <Field label="SEAT" value="01A" />
                <Field label="DATE" value={date} />
                <Field label="BOARDING" value={time} />
              </div>

              {/* Departure-board status line. */}
              <div className="relative mt-6 flex items-center gap-3 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5" aria-live="polite">
                <span className={`h-2 w-2 rounded-full ${cleared ? "bg-web-red" : "animate-pulse bg-web-cyan"}`} />
                <span className="font-mono text-[12px] text-web-cyan sm:text-[13px]">
                  <SplitFlap text={STEPS[Math.min(step, STEPS.length - 1)]} width={17} />
                </span>
                {step === WORLD_STEP && !worldReady && (
                  <span className="ml-auto hidden font-mono text-[10px] text-paper/40 sm:inline">waiting for the 3D world…</span>
                )}
              </div>

              {/* The stamp lands once you're cleared. */}
              {/* On phones it lands top-right (beside the header), on wider screens beside the buttons. */}
              <AnimatePresence>
                {cleared && (
                  <div className="pointer-events-none absolute right-2 top-2 origin-top-right scale-75 sm:bottom-12 sm:right-10 sm:top-auto sm:origin-bottom-right sm:scale-100">
                  <motion.div
                    initial={reduced ? { opacity: 0.9 } : { opacity: 0, scale: 2.4, rotate: -24 }}
                    animate={{ opacity: 0.9, scale: 1, rotate: -12 }}
                    transition={{ type: "spring", stiffness: 520, damping: 18 }}
                    className="stamp"
                    aria-hidden
                  >
                    <p className="text-[10px] tracking-[0.3em]">★ IMMIGRATION ★</p>
                    <p className="font-display text-2xl font-black tracking-[0.12em]">CLEARED</p>
                    <p className="text-[9px] tracking-[0.25em]">{date} · WELCOME</p>
                  </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {cleared && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.35 }} className="relative mt-6">
                  <div className="flex flex-wrap gap-2">
                    <button
                      ref={enterRef}
                      type="button"
                      onClick={() => enter(withSound)}
                      onFocus={() => setWithSound(true)}
                      onMouseEnter={() => setWithSound(true)}
                      className="flex items-center gap-2 rounded-full bg-web-red px-5 py-2.5 font-display text-sm font-semibold text-ink-950 shadow-[0_0_30px_-6px_rgba(89,213,194,0.8)] transition-transform hover:scale-[1.03]"
                    >
                      <Volume2 size={15} /> Board with sound <span className="font-mono text-xs opacity-60">⏎</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => enter(false)}
                      onFocus={() => setWithSound(false)}
                      onMouseEnter={() => setWithSound(false)}
                      className="flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 font-display text-sm text-paper/75 transition-colors hover:border-web-red/60 hover:text-paper"
                    >
                      <VolumeX size={15} /> Board muted <span className="font-mono text-xs opacity-50">esc</span>
                    </button>
                  </div>
                  <p className="mt-3 font-mono text-[10px] tracking-wide text-paper/40">
                    Sound: ambient music, effects and a narrated tour. Toggle anytime.
                  </p>
                </motion.div>
              )}
            </motion.div>

            {/* Tear line between pass and stub. */}
            <div className="perforation" aria-hidden />

            {/* Stub: tears off and falls away on boarding. */}
            <motion.div
              initial={{ opacity: 0, y: 40, rotateX: 25 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ x: 60, y: 260, rotate: 16, opacity: 0, transition: { duration: 0.8, ease: [0.5, 0, 0.75, 0] } }}
              transition={{ duration: 0.8, delay: 0.08, ease }}
              className="pass relative flex flex-col justify-between gap-4 rounded-b-3xl p-6 sm:w-[220px] sm:rounded-r-3xl sm:rounded-bl-none sm:p-7"
            >
              <div className="pass-sheen pointer-events-none absolute inset-0" aria-hidden />
              <div className="relative grid grid-cols-3 gap-3 sm:grid-cols-1">
                <Field label="FROM" value="YOU" />
                <Field label="TO" value="YUVARAJA" accent />
                <Field label="CLASS" value="FULL-STACK" />
              </div>
              <div className="relative text-paper/80">
                <Barcode seed={name + date} />
                <p className="mt-1 text-center font-mono text-[9px] tracking-[0.3em] text-paper/40">YS001 · {date}</p>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
