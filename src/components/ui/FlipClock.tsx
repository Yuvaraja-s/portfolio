import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** Whole years, months, days, hours, minutes and seconds from `from` to `to`. */
function span(from: Date, to: Date) {
  let y = to.getFullYear() - from.getFullYear();
  let m = to.getMonth() - from.getMonth();
  let anchor = new Date(from.getFullYear() + y, from.getMonth() + m, from.getDate());
  if (anchor > to) {
    m -= 1;
    anchor = new Date(from.getFullYear() + y, from.getMonth() + m, from.getDate());
  }
  if (m < 0) {
    y -= 1;
    m += 12;
  }
  let rest = Math.floor((to.getTime() - anchor.getTime()) / 1000);
  const d = Math.floor(rest / 86400);
  rest -= d * 86400;
  const h = Math.floor(rest / 3600);
  rest -= h * 3600;
  return { y, m, d, h, min: Math.floor(rest / 60), s: rest % 60 };
}

function Digit({ v }: { v: string }) {
  return (
    <span className="flip-digit">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={v}
          initial={{ rotateX: -90, opacity: 0 }}
          animate={{ rotateX: 0, opacity: 1 }}
          exit={{ rotateX: 90, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block origin-center"
        >
          {v}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Unit({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`flex gap-1 font-display text-[clamp(1.2rem,5.6vw,2.6rem)] ${accent ? "text-web-gold" : "text-paper"}`}>
        {String(value).padStart(2, "0").split("").map((c, i) => (
          <Digit key={i} v={c} />
        ))}
      </div>
      <span className="font-mono text-[8px] uppercase tracking-[0.2em] text-mist sm:text-[10px] sm:tracking-[0.3em]">{label}</span>
    </div>
  );
}

/** A flip clock counting up from a start date, ticking every second. */
export default function FlipClock({ from, caption }: { from: Date; caption: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const t = span(from, now);
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="kicker">{caption}</p>
      <div className="flex flex-wrap items-start justify-center gap-x-1.5 gap-y-4 sm:gap-x-5" role="timer" aria-label={`${t.y} years, ${t.m} months, ${t.d} days`}>
        <Unit value={t.y} label="Years" accent />
        <Unit value={t.m} label="Months" />
        <Unit value={t.d} label="Days" />
        <span className="hidden self-center font-display text-3xl text-ink-600 sm:block">:</span>
        <Unit value={t.h} label="Hrs" />
        <Unit value={t.min} label="Min" />
        <Unit value={t.s} label="Sec" />
      </div>
    </div>
  );
}
