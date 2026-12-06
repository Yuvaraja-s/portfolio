import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Boxes, Move3d, RotateCcw, Sparkles } from "lucide-react";
import { stackLayers } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import { isOff } from "../../lib/testSwitches";
import Reveal from "../ui/Reveal";
import type { LabBridge, LabLighting, LabMaterial, LabSettings } from "../three/lab/StackEngine";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const StackEngine = lazy(() => import("../three/lab/StackEngine"));

/** Phones and tablets: same test as StackEngine's LITE (kept here so the lazy chunk isn't pulled in). */
const LITE = typeof window !== "undefined" && window.matchMedia("(hover: none), (max-width: 767px)").matches;

const MATERIALS: { key: LabMaterial; label: string }[] = [
  { key: "glass", label: "Glass" },
  { key: "chrome", label: "Chrome" },
  { key: "matte", label: "Matte" },
  { key: "iridescent", label: "Iridescent" },
];

const LIGHTS: { key: LabLighting; label: string }[] = [
  { key: "studio", label: "Studio" },
  { key: "neon", label: "Neon" },
  { key: "sunset", label: "Sunset" },
  { key: "torch", label: "Torch" },
];

const SWATCHES = [
  { name: "Graphite", hex: "#2a3550" },
  { name: "Pearl", hex: "#e8e4da" },
  { name: "Crimson", hex: "#e4123a" },
  { name: "Cobalt", hex: "#1f6fff" },
  { name: "Aurum", hex: "#e4123a" },
];

const DEFAULTS: LabSettings = {
  material: "glass",
  bodyColor: "#e8e4da",
  tintByLayer: true,
  lighting: "studio",
  lightAngle: 40,
  explode: 0,
  scrollDriven: true,
  autoRotate: true,
  rotation: 0,
  selected: null,
};

function Label({ children }: { children: string }) {
  return <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.25em] text-paper/72">{children}</p>;
}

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

  const selected = s.selected !== null ? stackLayers[s.selected] : null;

  return (
    <section id="stack" ref={sectionRef} className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="03"
        kicker="Stack Lab"
        title="My stack, as a"
        accent="machine."
        description="Drag to spin it 360°. Explode it, swap its material, colour and lighting, and click any layer to see what's inside. Each small block is one skill."
      />

      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        <Reveal variant="wipe">
          <div data-tour="stack-engine" className="glass relative h-[440px] overflow-hidden sm:h-[580px]">
            <div className="absolute inset-0">
              {LITE && !mounted && (
                <button
                  type="button"
                  onClick={startOnPhone}
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-paper"
                >
                  <Boxes size={40} className="text-web-cyan" />
                  <span className="font-display text-lg font-semibold">Tap to load the 3D machine</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-paper/72">Interactive · uses more battery</span>
                </button>
              )}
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
                  <span className="glass-soft rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-paper/90 sm:px-2.5 sm:py-1 sm:text-[10px]">
                    <span className="sm:hidden">{l.label.split(/[ ,]/)[0]}</span>
                    <span className="hidden sm:inline">{l.label}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/78">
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
        </Reveal>

        <Reveal delay={0.15}>
          <div data-tour="stack-controls" className="glass flex h-full flex-col gap-6 p-6 sm:p-7">
            <div>
              <Label>Material</Label>
              <div className="flex flex-wrap gap-2">
                {MATERIALS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    className="seg"
                    aria-pressed={s.material === m.key}
                    onClick={() => patch({ material: m.key })}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Colour</Label>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  className="seg"
                  aria-pressed={s.tintByLayer}
                  onClick={() => patch({ tintByLayer: true })}
                >
                  By layer
                </button>
                {SWATCHES.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.name}
                    aria-pressed={!s.tintByLayer && s.bodyColor === c.hex}
                    title={c.name}
                    onClick={() => patch({ bodyColor: c.hex, tintByLayer: false })}
                    className="h-7 w-7 rounded-full border-2 border-white/15 transition-transform hover:scale-110 aria-pressed:border-web-cyan aria-pressed:ring-2 aria-pressed:ring-web-cyan/40"
                    style={{ background: c.hex }}
                  />
                ))}
                <label
                  className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full border-2 border-dashed border-white/30"
                  title="Custom colour"
                  style={{ background: `conic-gradient(#e4123a, #1f6fff, #e4123a, #e4123a, #4de3ff, #1f6fff, #e4123a, #e4123a)` }}
                >
                  <span className="sr-only">Custom colour</span>
                  <input
                    type="color"
                    value={s.bodyColor}
                    onChange={(e) => patch({ bodyColor: e.target.value, tintByLayer: false })}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
              </div>
            </div>

            <div>
              <Label>Lighting</Label>
              <div className="flex flex-wrap gap-2">
                {LIGHTS.map((l) => (
                  <button
                    key={l.key}
                    type="button"
                    className="seg"
                    aria-pressed={s.lighting === l.key}
                    onClick={() => patch({ lighting: l.key })}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-paper/72">
                Angle
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={s.lightAngle}
                  onChange={(e) => patch({ lightAngle: Number(e.target.value) })}
                  className="flex-1"
                />
              </label>
            </div>

            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <Label>Exploded view</Label>
                <button
                  type="button"
                  className="seg -mt-2.5 !px-2.5 !py-1 !text-[9px]"
                  aria-pressed={s.scrollDriven}
                  onClick={() => patch({ scrollDriven: !s.scrollDriven })}
                >
                  <Sparkles size={10} className="mr-1 inline" /> Scroll-driven
                </button>
              </div>
              <input
                ref={explodeInput}
                type="range"
                min={0}
                max={100}
                defaultValue={0}
                aria-label="Explode amount"
                onChange={(e) => patch({ scrollDriven: false, explode: Number(e.target.value) / 100 })}
              />
              <label className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-paper/72">
                Rotate
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={s.rotation}
                  onChange={(e) => patch({ rotation: Number(e.target.value), autoRotate: false })}
                  className="flex-1"
                />
              </label>
            </div>

            <div className="border-t border-white/10 pt-5">
              <Label>Layers · top to bottom</Label>
              <div className="flex flex-wrap gap-2">
                {[...stackLayers].reverse().map((l) => {
                  const i = stackLayers.indexOf(l);
                  return (
                    <button
                      key={l.key}
                      type="button"
                      data-tour={`stack-layer-${l.key}`}
                      className="seg flex items-center gap-1.5"
                      aria-pressed={s.selected === i}
                      onClick={() => patch({ selected: s.selected === i ? null : i })}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: l.color }} />
                      {l.label.split(",")[0]}
                    </button>
                  );
                })}
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={selected?.key ?? "none"}
                  initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
                  transition={{ duration: 0.3 }}
                  className="mt-4 min-h-[7rem]"
                >
                  {selected ? (
                    <>
                      <p className="font-display text-lg font-semibold" style={{ color: selected.color }}>
                        {selected.label}
                      </p>
                      <p className="mt-1 text-sm text-paper/80">{selected.blurb}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {selected.skills.map((sk) => (
                          <span key={sk} className="chip">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-paper/88">
                      Pick a layer, or click one on the machine, to inspect its skills.
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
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
