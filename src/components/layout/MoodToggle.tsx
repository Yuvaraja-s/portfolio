import { Moon } from "lucide-react";
import { MOODS, MOOD_KEYS, mood, useMood } from "../../lib/mood";

/** Swatch of a mood: its horizon over its sky, with the moon. */
function Swatch({ k }: { k: keyof typeof MOODS }) {
  const m = MOODS[k];
  return (
    <span
      aria-hidden
      className="relative block h-4 w-4 overflow-hidden rounded-full border border-white/30"
      style={{ background: `linear-gradient(${m.zenith}, ${m.horizon})` }}
    >
      <span className="absolute right-[2px] top-[2px] h-1.5 w-1.5 rounded-full" style={{ background: m.moon }} />
    </span>
  );
}

/** Navbar button: cycles the world's colour grade. */
export default function MoodToggle({ className = "" }: { className?: string }) {
  const current = useMood();
  const next = MOOD_KEYS[(MOOD_KEYS.indexOf(current) + 1) % MOOD_KEYS.length];
  return (
    <button
      type="button"
      onClick={() => mood.cycle()}
      data-tour="mood-toggle"
      aria-label={`World mood: ${MOODS[current].label}. Switch to ${MOODS[next].label}`}
      title={`Mood: ${MOODS[current].label}`}
      data-cursor-hover
      className={`h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/5 transition-colors hover:border-web-champagne ${className}`}
    >
      <Swatch k={current} />
    </button>
  );
}

/** The three moods side by side, for the phone menu. */
export function MoodPicker() {
  const current = useMood();
  return (
    <div className="mt-5">
      <p className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-mist">
        <Moon size={12} /> World mood
      </p>
      <div className="flex gap-2" role="group" aria-label="World mood">
        {MOOD_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={current === k}
            onClick={() => mood.set(k)}
            className="seg flex items-center gap-2 !px-3 !py-2 aria-pressed:border-web-champagne"
          >
            <Swatch k={k} /> {MOODS[k].label}
          </button>
        ))}
      </div>
    </div>
  );
}
