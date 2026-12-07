import { useEffect } from "react";
import { audio, useAudio } from "../../lib/audio";

/** Animated equaliser button that turns music, effects and narration on/off. */
export default function SoundToggle() {
  const { enabled } = useAudio();
  return (
    <button
      type="button"
      onClick={() => audio.toggle()}
      aria-pressed={enabled}
      aria-label={enabled ? "Turn sound off" : "Turn sound on"}
      title={enabled ? "Sound on" : "Sound off"}
      data-cursor-hover
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center gap-[3px] rounded-full border border-white/25 bg-white/5 transition-colors hover:border-web-champagne"
    >
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={`eq-bar w-[3px] rounded-full ${enabled ? "bg-web-champagne" : "bg-paper/50"}`}
          style={{ animationDelay: `${-i * 0.27}s`, animationPlayState: enabled ? "running" : "paused", height: enabled ? undefined : 4 }}
        />
      ))}
    </button>
  );
}

/** Soft ticks when hovering anything clickable (only while sound is on). */
export function HoverTicks() {
  useEffect(() => {
    let last: Element | null = null;
    let lastAt = 0;
    const onOver = (e: PointerEvent) => {
      if (!audio.get().enabled || e.pointerType !== "mouse") return;
      const el = (e.target as HTMLElement | null)?.closest("a, button, [data-cursor-hover]");
      if (!el || el === last) return;
      last = el;
      const now = performance.now();
      if (now - lastAt < 70) return;
      lastAt = now;
      audio.tick();
    };
    const onOut = (e: PointerEvent) => {
      if (!(e.relatedTarget as HTMLElement | null)?.closest?.("a, button, [data-cursor-hover]")) last = null;
    };
    window.addEventListener("pointerover", onOver);
    window.addEventListener("pointerout", onOut);
    return () => {
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerout", onOut);
    };
  }, []);
  return null;
}
