import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Boxes, Move3d, RotateCcw } from "lucide-react";
import { stackLayers } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import { isOff } from "../../lib/testSwitches";
import Reveal from "../ui/Reveal";
import SkillBoard from "./SkillBoard";
import type { LabBridge, LabSettings } from "../three/lab/StackEngine";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const StackEngine = lazy(() => import("../three/lab/StackEngine"));

/** Phones and tablets: same test as StackEngine's LITE (kept here so the lazy chunk isn't pulled in). */
const LITE = typeof window !== "undefined" && window.matchMedia("(hover: none), (max-width: 767px)").matches;

const DEFAULTS: LabSettings = {
  material: "glass",
  bodyColor: "#fbf6ec",
  tintByLayer: true,
  lighting: "studio",
  lightAngle: 40,
  explode: 0,
  scrollDriven: true,
  autoRotate: true,
  rotation: 0,
  selected: null,
};

export default function StackLab() {
  const [s, setS] = useState<LabSettings>(DEFAULTS);
  const [inView, setInView] = useState(false);
  const [mounted, setMounted] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const explodeInput = useRef<HTMLInputElement | null>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const bridge = useRef<LabBridge>({ section: sectionRef, explodeInput, labels }).current;

  const patch = (p: Partial<LabSettings>) => setS((prev) => ({ ...prev, ...p }));

  // Phones only start the lab's 3D engine when tapped, and drop it once it
  // scrolls away: a second WebGL engine next to the 3D world crashed iOS Safari.
  const tapped = useRef(false);

  // Mount the canvas once it's near the viewport; only render frames while visible.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (!LITE) {
          if (entry.isIntersecting) setMounted(true);
        } else if (!entry.isIntersecting) {
          tapped.current = false;
          setMounted(false);
        }
      },
      { rootMargin: "300px 0px" }
    );
    if (isOff("lab")) return;
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const startOnPhone = () => {
    if (isOff("lab")) return;
    tapped.current = true;
    setMounted(true);
  };

  useEffect(() => {
    if (reducedMotion) setS((prev) => ({ ...prev, scrollDriven: false, autoRotate: false, explode: 0.6 }));
  }, [reducedMotion]);

  return (
    <section id="stack" ref={sectionRef} className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="03"
        kicker="Stack Lab"
        title="My stack, as a"
        accent="machine."
        description="Drag to spin it 360°, explode it into layers, and click any layer to highlight it. Each small block is one skill."
      />

      <div>
        <Reveal variant="wipe">
          {LITE && !mounted ? (
            <div data-tour="stack-engine" className="glass relative overflow-hidden">
              <SkillBoard layers={stackLayers} onLoad={startOnPhone} />
            </div>
          ) : (
          <div data-tour="stack-engine" data-cursor="Drag" className="glass relative h-[460px] overflow-hidden sm:h-[640px]">
            <div className="absolute inset-0">
              {mounted && (
                <Suspense fallback={null}>
                  <StackEngine
                    settings={s}
                    bridge={bridge}
                    active={inView}
                    onSelect={(i) => patch({ selected: i })}
                  />
                </Suspense>
              )}
            </div>

            {/* projected layer labels */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
              {stackLayers.map((l, i) => (
                <div
                  key={l.key}
                  ref={(el) => (labels.current[i] = el)}
                  className="absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap opacity-0 transition-opacity sm:gap-2"
                >
                  <span className="h-px w-3 sm:w-6" style={{ background: l.color }} />
                  <span className="glass-soft rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-paper sm:px-2.5 sm:py-1 sm:text-[10px]">
                    <span className="sm:hidden">{l.label.split(/[ ,]/)[0]}</span>
                    <span className="hidden sm:inline">{l.label}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mist">
              <Move3d size={14} /> Drag to rotate
            </div>

            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="seg"
                aria-pressed={s.autoRotate}
                onClick={() => patch({ autoRotate: !s.autoRotate })}
              >
                360° spin
              </button>
              <button
                type="button"
                className="seg"
                aria-pressed={!s.scrollDriven && s.explode > 0.5}
                onClick={() => patch({ scrollDriven: false, explode: s.explode > 0.5 && !s.scrollDriven ? 0 : 1 })}
              >
                <Boxes size={12} className="mr-1 inline" />
                {!s.scrollDriven && s.explode > 0.5 ? "Assemble" : "Explode"}
              </button>
              <button type="button" className="seg" onClick={() => setS(DEFAULTS)}>
                <RotateCcw size={12} className="mr-1 inline" /> Reset
              </button>
            </div>
          </div>
          )}
        </Reveal>

      </div>

      {/* Full skills list for screen readers and no-WebGL visitors */}
      <ul className="sr-only">
        {stackLayers.map((l) => (
          <li key={l.key}>
            {l.label}: {l.skills.join(", ")}
          </li>
        ))}
      </ul>
    </section>
  );
}
