import { useEffect, useState } from "react";
import { useChapter } from "../../components/hud/useChapter";

const BASE = import.meta.env.BASE_URL;
const still = (n: number, w: 800 | 1600) => `${BASE}city/stills/ch${n}-${w}.webp`;

/**
 * The still city behind the page (reduced motion, no WebGL, or a lost
 * context): one picture per chapter, rendered from the live scene,
 * crossfading as the reader moves between chapters. Only the chapter's own
 * picture and the one fading out are ever loaded.
 */
export default function CityBackdrop() {
  const chapter = useChapter();
  const [shown, setShown] = useState<{ now: number; was: number | null }>({ now: chapter, was: null });

  useEffect(() => {
    setShown((s) => (s.now === chapter ? s : { now: chapter, was: s.now }));
    // The outgoing picture is dropped once the crossfade is over.
    const t = window.setTimeout(() => setShown((s) => ({ now: s.now, was: null })), 900);
    return () => window.clearTimeout(t);
  }, [chapter]);

  return (
    <div
      className="fixed inset-x-0 top-0 -z-10 h-screen overflow-hidden supports-[height:100lvh]:h-[100lvh]"
      aria-hidden
      data-city-still={shown.now + 1}
      style={{ background: "radial-gradient(ellipse 120% 70% at 50% 100%, #2a0a10 0%, transparent 60%), linear-gradient(#08090c 0%, #191b22 100%)" }}
    >
      {[shown.was, shown.now].map((n, i) =>
        n === null ? null : (
          <img
            key={n}
            src={still(n + 1, 1600)}
            srcSet={`${still(n + 1, 800)} 800w, ${still(n + 1, 1600)} 1600w`}
            sizes="100vw"
            alt=""
            decoding="async"
            className="city-still absolute inset-0 h-full w-full object-cover"
            data-still={n + 1}
            style={{ opacity: i === 1 ? 1 : 0, animation: i === 1 && shown.was !== null ? "city-still-in 0.8s ease both" : undefined }}
          />
        ),
      )}
      <style>{"@keyframes city-still-in { from { opacity: 0; } to { opacity: 1; } }"}</style>
    </div>
  );
}
