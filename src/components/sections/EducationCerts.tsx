import { useRef, useState } from "react";
import { useLockedDrag, useVelocity } from "../../hooks/useLockedDrag";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Award, ChevronLeft, ChevronRight, ExternalLink, GraduationCap } from "lucide-react";
import { certifications, education } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import { CREAM, inkOn, ORANGE, RED, YELLOW } from "../../lib/palette";

type Page = {
  kind: "Education" | "Certificate";
  title: string;
  sub: string;
  when: string;
  note: string;
  url?: string;
  colour: string;
};

const PAGES: Page[] = [
  { kind: "Education", title: education.degree, sub: education.school, when: education.period, note: education.note, colour: YELLOW },
  ...certifications.map((c, i) => ({
    kind: "Certificate" as const,
    title: c.title,
    sub: c.issuer,
    when: c.year,
    note: c.note,
    url: c.certUrl,
    colour: [RED, ORANGE, CREAM][i % 3],
  })),
];

/** Drag distance (px) for a full page turn. */
const TURN = 220;
/** Phones turn pages with a sideways swipe, so an up-or-down swipe still scrolls the page. */
const TOUCH = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

function Sheet({ page, i, at, flip }: { page: Page; i: number; at: number; flip: ReturnType<typeof useMotionValue<number>> }) {
  const fg = inkOn(page.colour);
  const Icon = page.kind === "Education" ? GraduationCap : Award;
  const turned = i < at;
  const depth = i - at; // 0 = the page on top
  // Only the top page (turning forward) and the last turned page (turning back) follow the drag.
  const angle = useTransform(flip, (f) => {
    if (depth === 0 && f > 0) return f * 180;
    if (i === at - 1 && f < 0) return 180 + f * 180;
    return turned ? 180 : 0;
  });
  const transform = useTransform(angle, (a) => `rotateX(${a}deg)`);
  const opacity = useTransform(angle, (a) => (a > 150 ? Math.max(0, 1 - (a - 150) / 25) : 1));

  return (
    <motion.article
      style={{ transform, opacity, zIndex: turned ? 1 : 100 - depth }}
      animate={{ y: turned ? 0 : Math.min(depth, 3) * 7 }}
      className="absolute inset-0 origin-top rounded-b-2xl border-[4px] border-t-0 border-ink-950 [backface-visibility:hidden]"
    >
      <div className="flex h-full flex-col overflow-hidden p-5 pt-9 [&_*]:![text-shadow:none] sm:p-8 sm:pt-12" style={{ background: page.colour, color: fg }}>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.3em]">
            <Icon size={18} /> {page.kind}
          </span>
          <span className="font-hero text-3xl font-black leading-none">{String(i + 1).padStart(2, "0")}</span>
        </div>
        <h3 className="mt-5 break-words font-display text-[clamp(1.4rem,6vw,2.25rem)] leading-[1.02] tracking-[0.02em]">{page.title}</h3>
        <p className="mt-2 text-base font-semibold">{page.sub}</p>
        <p className="mt-1 font-mono text-xs uppercase tracking-widest opacity-75">{page.when}</p>
        <p className="mt-auto border-t-[3px] border-current pt-3 text-xs leading-relaxed opacity-90 sm:pt-4 sm:text-sm">{page.note}</p>
        {page.url && (
          <a
            href={page.url}
            target="_blank"
            rel="noreferrer"
            onPointerDown={(e) => e.stopPropagation()}
            className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border-[3px] border-current px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest"
          >
            View certificate <ExternalLink size={12} />
          </a>
        )}
      </div>
    </motion.article>
  );
}

/** Education and certifications as a ring-bound pad: drag a page up to turn it over the rings. */
export default function EducationCerts() {
  const [at, setAt] = useState(0);
  const flip = useMotionValue(0); // -1..1 while dragging: >0 turns forward, <0 turns back
  const pad = useRef<HTMLDivElement>(null);
  const vel = useVelocity();
  const last = PAGES.length - 1;

  const go = (dir: 1 | -1) => {
    if ((dir > 0 && at >= last) || (dir < 0 && at <= 0)) {
      animate(flip, 0, { type: "spring", stiffness: 300, damping: 26 });
      return;
    }
    animate(flip, dir, { duration: 0.35, ease: [0.3, 0, 0.2, 1] }).then(() => {
      setAt((a) => a + dir);
      flip.jump(0);
    });
  };

  const along = (dx: number, dy: number) => (TOUCH ? dx : dy);
  const { wasDrag } = useLockedDrag(pad, TOUCH ? "x" : "y", {
    start: (_x, _y, t) => vel.reset(0, t),
    move: (dx, dy, t) => {
      vel.push(along(dx, dy), t);
      // drag up (or swipe left) to turn forward, down (or right) to turn back
      let f = -along(dx, dy) / TURN;
      if (at >= last) f = Math.min(f, 0.12);
      if (at <= 0) f = Math.max(f, -0.12);
      flip.set(Math.max(-1, Math.min(1, f)));
    },
    end: (dx, dy, t) => {
      const f = flip.get();
      const v = -vel.get(along(dx, dy), t);
      if (f > 0.35 || v > 0.6) go(1);
      else if (f < -0.35 || v < -0.6) go(-1);
      else animate(flip, 0, { type: "spring", stiffness: 300, damping: 26 });
    },
    cancel: () => animate(flip, 0),
  });

  return (
    <section id="education" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="07"
        kicker="Education"
        title="Training"
        accent="arc."
        description="Engineering fundamentals first, then deliberate practice in full-stack and applied AI. Flip through the pad."
      />

      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="mx-auto w-full min-w-0 max-w-[360px] [perspective:1400px] sm:max-w-[420px] [perspective-origin:50%_-40%]">
          <div
            data-tour="education-card"
            ref={pad}
            onClick={(e) => {
              if (wasDrag() || (e.target as HTMLElement).closest("a")) return;
              go(1);
            }}
            data-cursor="Flip"
            className="relative cursor-grab select-none [transform:rotateX(4deg)] sm:[transform:rotateX(14deg)] [transform-style:preserve-3d] active:cursor-grabbing"
          >
            {/* backing board */}
            <div aria-hidden className="absolute inset-x-0 -bottom-6 top-6 rounded-b-2xl border-[4px] border-ink-950 bg-ink-800 shadow-[12px_12px_0_#e63027]" />
            <div className="relative aspect-[4/5] [transform-style:preserve-3d] sm:aspect-[5/5.4]">
              {PAGES.map((p, i) => (
                <Sheet key={p.title} page={p} i={i} at={at} flip={flip} />
              ))}
            </div>
            {/* binding rings */}
            <div aria-hidden className="absolute -top-4 left-0 right-0 z-[200] flex justify-evenly" style={{ transform: "translateZ(20px)" }}>
              {Array.from({ length: 7 }).map((_, k) => (
                <span key={k} className="h-9 w-4 rounded-full border-[4px] border-ink-950 bg-paper shadow-[2px_2px_0_#0a0a0a]" />
              ))}
            </div>
          </div>

          <div className="mt-12 flex items-center justify-center gap-4">
            <button type="button" aria-label="Previous page" onClick={() => go(-1)} disabled={at === 0} className="seg !p-2 disabled:opacity-30">
              <ChevronLeft size={16} />
            </button>
            <span className="min-w-[5.5rem] text-center font-mono text-xs uppercase tracking-[0.3em] text-mist">
              <span className="text-paper">{String(at + 1).padStart(2, "0")}</span> / {String(PAGES.length).padStart(2, "0")}
            </span>
            <button type="button" aria-label="Next page" data-tour="pad-next" onClick={() => go(1)} disabled={at === last} className="seg !p-2 disabled:opacity-30">
              <ChevronRight size={16} />
            </button>
          </div>
          <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-mist">
            <span className="text-web-champagne">✦</span> {TOUCH ? "Swipe left or right to turn pages" : "Drag a page up to turn it, down to turn back"}
          </p>
        </div>

        {/* contents: every page at a glance, each one a jump */}
        <ol className="mx-auto w-full min-w-0 max-w-xl space-y-3 lg:max-w-none">
          {PAGES.map((p, i) => {
            const on = i === at;
            const c = p.colour === CREAM ? RED : p.colour;
            return (
              <li key={p.title}>
                <button
                  type="button"
                  onClick={() => setAt(i)}
                  aria-pressed={on}
                  className="flex w-full min-w-0 items-center gap-4 overflow-hidden rounded-2xl border-[3px] bg-ink-900 px-4 py-3 text-left transition-[box-shadow,transform]"
                  style={{
                    borderColor: on ? c : "#2e2e2e",
                    boxShadow: on ? `6px 6px 0 ${c}` : "none",
                    transform: on ? "translate(-3px,-3px)" : "none",
                  }}
                >
                  <span className="font-hero text-2xl font-black" style={{ color: c }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.25em] text-mist">
                      {p.kind} · {p.when}
                    </span>
                    <span className="block truncate font-display text-xl tracking-[0.02em] text-paper">{p.title}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
