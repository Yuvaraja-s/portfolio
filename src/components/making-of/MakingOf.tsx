import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent } from "framer-motion";
import { useTrackProgress } from "../../hooks/useTrackProgress";
import { MoveHorizontal, X } from "lucide-react";

const BASE = import.meta.env.BASE_URL;

/**
 * Real screenshots: the site built at evenly spaced commits of its own git
 * history, captured headless at 1280×720. The last frame is the current site.
 */
const FRAMES = [
  { hash: "f4ab2f1", date: "14 Aug 2026", note: "First commit: a 3D web behind a classic hero" },
  { hash: "b82aaa3", date: "14 Aug 2026", note: "Reduced motion respected everywhere" },
  { hash: "cd5afe8", date: "05 Dec 2026", note: "The big rebuild: giant type and a guided tour" },
  { hash: "979071c", date: "06 Dec 2026", note: "A terminal boot loader, later replaced" },
  { hash: "2673942", date: "06 Dec 2026", note: "Fixing an iPhone Safari crash on tour start" },
  { hash: "491866f", date: "06 Dec 2026", note: "A moonlit sea with solid rocks" },
  { hash: "016599f", date: "06 Dec 2026", note: "Theme experiments: cyan light" },
  { hash: "da2e3da", date: "07 Dec 2026", note: "Boarding-pass loader; DEVELOPER behind the name" },
  { hash: "1ab791f", date: "06 Dec 2026", note: "Extruded card titles and floating shadows" },
  { hash: "385177d", date: "07 Dec 2026", note: "A warm palette, later dropped" },
  { hash: "ca8e6b5", date: "07 Dec 2026", note: "Comic-book type: Bangers and Comic Neue" },
  { hash: "a5430ec", date: "07 Dec 2026", note: "Ruby & Platinum" },
].map((f, i) => ({ ...f, src: `${BASE}making-of/${String(i + 1).padStart(2, "0")}.webp` }));

const CHAPTERS = [
  {
    kicker: "Stack",
    title: "React, Vite and one canvas",
    body: "React 18 and TypeScript on Vite, styled with Tailwind. A single React Three Fiber canvas sits behind the whole page; framer-motion drives the interface and Lenis smooths the scroll. The 3D world is lazy-loaded so the page paints first.",
  },
  {
    kicker: "World",
    title: "A dive that is all shader",
    body: "Sky, sea, light shafts, marine snow and the seabed are custom GLSL. Each section is a depth on one dive, from the surface down to 4,000 m and back up at Contact: the water darkens, the music muffles and the gauge counts the metres as you scroll. Picking a project lights it on the seabed and tints the water around it.",
  },
  {
    kicker: "Tour",
    title: "A guided descent",
    body: "The tour narrates each section, moves the camera, points at the parts that matter and works the interactive pieces itself. The music ducks under the voice.",
  },
  {
    kicker: "Colour",
    title: "Ruby & Platinum",
    body: "Orange and yellow were tried and dropped: dim yellow on near-black reads as olive, and red-to-yellow gradients turn orange. Ruby carries actions, platinum carries highlights, and every text pairing was checked for contrast against the night sea.",
  },
  {
    kicker: "Performance",
    title: "Built to survive phones",
    body: "The avatar GLB is meshopt and WebP compressed and loads at idle time. Phones get fewer particles, lighter meshes, no bloom and taps instead of hover. With reduced motion, without WebGL, or if the graphics card drops out, the dive becomes still layers that change with depth.",
  },
];

/** Screenshots scrubbed by scroll, like a timelapse of the build. */
function Timelapse({ container }: { container: React.RefObject<HTMLDivElement> }) {
  const track = useRef<HTMLDivElement>(null);
  const scrollYProgress = useTrackProgress(track, container);
  const [i, setI] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setI(Math.min(FRAMES.length - 1, Math.max(0, Math.floor(v * FRAMES.length)))));
  const f = FRAMES[i];

  return (
    <div ref={track} style={{ height: `${FRAMES.length * 45}vh` }} className="relative">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center px-4">
        <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-ink-700 bg-black">
          {FRAMES.map((fr, k) => (
            <img
              key={fr.hash}
              src={fr.src}
              alt={k === i ? `The site at commit ${fr.hash}: ${fr.note}` : ""}
              width={960}
              height={540}
              loading={k < 3 ? "eager" : "lazy"}
              className={`${k === 0 ? "relative" : "absolute inset-0"} block h-auto w-full transition-opacity duration-150 ${k === i ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div aria-hidden className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.6))]" />
        </div>
        <div className="mt-5 flex w-full max-w-5xl items-center justify-between gap-4 border-t border-web-gold/40 pt-3 font-mono text-[10px] uppercase tracking-[0.25em] text-mist sm:text-[11px]">
          <span>
            <span className="text-web-ruby-text">{f.hash}</span> · {f.date}
          </span>
          <span className="truncate text-right normal-case tracking-normal text-paper">{f.note}</span>
          <span className="shrink-0">
            {String(i + 1).padStart(2, "0")}/{FRAMES.length}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Drag the handle to wipe between the first commit and the site today. */
function Compare() {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative mx-auto w-full max-w-5xl select-none overflow-hidden rounded-2xl border border-ink-700 bg-black">
      <img src={`${BASE}making-of/now.webp`} alt="The site today" width={960} height={540} className="block h-auto w-full" draggable={false} />
      <img
        src={FRAMES[0].src}
        alt="The site at its first commit"
        width={960}
        height={540}
        draggable={false}
        className="absolute inset-0 block h-full w-full"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      />
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-web-gold shadow-[0_0_18px_rgba(224,33,63,0.8)]" style={{ left: `${pos}%` }}>
        <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-paper bg-web-gold text-paper">
          <MoveHorizontal size={18} />
        </span>
      </div>
      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-paper">
        Aug 2026
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-web-gold px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-paper">
        Today
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={0.5}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Wipe between the first version and today"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

/** Past looks side by side: the open one widens (hover or focus on desktop, tap on phones). */
const LOOKS = [0, 2, 5, 6, 9, 11].map((i) => FRAMES[i]);
function Looks() {
  const [open, setOpen] = useState(LOOKS.length - 1);
  return (
    <div className="mx-auto flex h-[22rem] w-full max-w-5xl flex-col gap-2 sm:h-80 sm:flex-row">
      {LOOKS.map((f, i) => {
        const on = i === open;
        return (
          <button
            key={f.hash}
            type="button"
            onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
            onFocus={() => setOpen(i)}
            onClick={() => setOpen(i)}
            aria-expanded={on}
            aria-label={`${f.date}: ${f.note}`}
            className="group relative min-h-0 min-w-0 overflow-hidden rounded-xl border border-ink-700 text-left transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ flexGrow: on ? 5 : 1, flexBasis: 0 }}
          >
            <img src={f.src} alt="" loading="lazy" className={`absolute inset-0 h-full w-full object-cover transition-[filter] duration-500 ${on ? "" : "grayscale brightness-50"}`} />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3">
              <span className={`block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-web-ruby-text ${on ? "" : "sm:hidden"}`}>{f.date}</span>
              {on && <span className="mt-1 block text-sm font-bold text-paper">{f.note}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Full-screen "how this site was built" page, opened at #/making-of. */
export default function MakingOf({ onClose }: { onClose: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    scroller.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <motion.div
      ref={scroller}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="How this site was built"
      data-lenis-prevent
      initial={{ clipPath: "inset(0 50% 0 50%)" }}
      animate={{ clipPath: "inset(0 0% 0 0%)" }}
      exit={{ clipPath: "inset(0 50% 0 50%)" }}
      transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
      className="fixed inset-0 z-[150] overflow-y-auto overscroll-contain bg-ink-950 text-paper outline-none"
    >
      <button
        type="button"
        onClick={onClose}
        className="fixed right-4 top-4 z-10 inline-flex items-center gap-2 rounded-full border border-ink-600 bg-ink-900/90 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-paper backdrop-blur transition-colors hover:border-web-gold"
      >
        <X size={14} /> Close
      </button>

      <header className="mx-auto flex min-h-[80svh] max-w-5xl flex-col justify-center px-5 sm:px-8">
        <p className="kicker">Making of</p>
        <h1 className="mt-5 font-display text-[clamp(3.2rem,12vw,9rem)] leading-[0.86] tracking-[0.01em]">
          How this site <span className="accent-word">was built</span>
        </h1>
        <p className="mt-6 max-w-lg text-base leading-relaxed text-mist">
          The stack, the shaders and the decisions behind it, plus a timelapse made of real screenshots from its own commit history.
          Scroll to play it.
        </p>
      </header>

      <div className="hairline mx-auto max-w-5xl" />
      <section className="mx-auto max-w-5xl px-5 pt-16 sm:px-8">
        <p className="kicker">Build timelapse</p>
        <p className="mt-3 max-w-lg text-sm text-mist">12 commits out of the site's history, each built and screenshotted headless.</p>
      </section>
      <Timelapse container={scroller} />

      <section className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        <p className="kicker">Then and now</p>
        <p className="mb-6 mt-3 max-w-lg text-sm text-mist">Drag across the picture: the first commit on the left, today on the right.</p>
        <Compare />
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-24 sm:px-8">
        <p className="kicker">Every look</p>
        <p className="mb-6 mt-3 max-w-lg text-sm text-mist">Six looks the site has worn on the way here. Point at one, or tap it, to open it.</p>
        <Looks />
      </section>

      <div className="mx-auto max-w-5xl space-y-24 px-5 pb-32 pt-8 sm:px-8">
        {CHAPTERS.map((c, i) => (
          <motion.section
            key={c.kicker}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ root: scroller, once: true, margin: "-60px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-6 md:grid-cols-[10rem_1fr]"
          >
            <p className="font-display text-6xl leading-none text-ink-600">{String(i + 1).padStart(2, "0")}</p>
            <div>
              <p className="kicker">{c.kicker}</p>
              <h2 className="mt-3 font-display text-[clamp(2rem,6vw,3.6rem)] leading-[0.92] tracking-[0.02em]">{c.title}</h2>
              <p className="mt-4 max-w-2xl leading-relaxed text-mist">{c.body}</p>
            </div>
          </motion.section>
        ))}
        <div className="hairline" />
        <button type="button" onClick={onClose} className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-web-ruby-text hover:text-paper">
          ← Back to the site
        </button>
      </div>
    </motion.div>
  );
}
