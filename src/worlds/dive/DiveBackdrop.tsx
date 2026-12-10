import { useEffect, useRef } from "react";
import { readStation } from "../../lib/world";
import { depthAtStation, depthNorm } from "./depth";
import Seascape from "./Seascape";

const band = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Specks of living light in the deep layer, placed by hand so the layout never shifts. */
const SPECKS = [
  [12, 64, 2], [21, 78, 1.5], [33, 58, 1], [41, 84, 2], [52, 70, 1.5], [58, 52, 1],
  [66, 80, 2], [74, 62, 1.5], [83, 74, 1], [89, 56, 2], [7, 46, 1], [47, 40, 1],
];
const specks = SPECKS.map(
  ([x, y, r]) => `radial-gradient(circle at ${x}% ${y}%, rgba(140,232,226,0.55) 0, rgba(140,232,226,0.12) ${r}px, transparent ${r * 4}px)`
).join(",");

/**
 * Each depth band's still layer, in order from the surface down. A layer's
 * opacity is how far into its band the page has scrolled; each covers the
 * ones above it, so they crossfade with depth.
 */
const LAYERS: { key: string; from: [number, number]; style: React.CSSProperties }[] = [
  {
    key: "shallows",
    from: [0.08, 0.3],
    style: {
      background: [
        "linear-gradient(100deg, transparent 38%, rgba(170,198,226,0.07) 44%, transparent 50%)",
        "linear-gradient(104deg, transparent 58%, rgba(170,198,226,0.05) 62%, transparent 67%)",
        "linear-gradient(97deg, transparent 18%, rgba(170,198,226,0.045) 22%, transparent 27%)",
        "radial-gradient(ellipse at 54% -10%, rgba(196,214,232,0.22), transparent 55%)",
        "linear-gradient(#24384c, #1b2a38 45%, #101b26)",
      ].join(","),
    },
  },
  {
    key: "twilight",
    from: [0.5, 0.66],
    style: {
      background: [
        "radial-gradient(ellipse at 50% -20%, rgba(70,98,128,0.22), transparent 60%)",
        "linear-gradient(#0f1d2a, #0b1722 50%, #060b12)",
      ].join(","),
    },
  },
  {
    key: "deep",
    from: [0.76, 0.86],
    style: { background: `${specks}, linear-gradient(#05080d, #030407 60%, #020305)` },
  },
];

/**
 * The Dive without WebGL or motion: the moonlit sea, then still layers for
 * the shallows, twilight and the deep that crossfade as you scroll down, and
 * back again as you scroll up.
 */
export default function DiveBackdrop() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const n = depthNorm(depthAtStation(readStation()));
      LAYERS.forEach((l, i) => {
        const el = refs.current[i];
        if (el) el.style.opacity = band(n, l.from[0], l.from[1]).toFixed(3);
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10" data-dive-backdrop aria-hidden>
      <div
        className="absolute inset-0"
        data-layer="surface"
        style={{
          backgroundColor: "#000000",
          backgroundImage:
            "radial-gradient(circle at 54% 14%, rgba(238,242,247,0.2), transparent 22%), linear-gradient(#040507, #10141c 62%, #08090c)",
        }}
      >
        <Seascape />
      </div>
      {LAYERS.map((l, i) => (
        <div
          key={l.key}
          ref={(el) => (refs.current[i] = el)}
          className="absolute inset-0"
          data-layer={l.key}
          style={{ ...l.style, opacity: 0 }}
        />
      ))}
    </div>
  );
}
