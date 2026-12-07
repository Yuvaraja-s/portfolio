import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Gauge, LucideIcon, Rocket, ShieldCheck, Zap } from "lucide-react";
import SectionHeading from "../ui/SectionHeading";
import { CREAM, INK, inkOn, onDark, PANEL, RED, WINE, YELLOW } from "../../lib/palette";

type Principle = {
  icon: LucideIcon;
  title: string;
  back: string;
};

const principles: Principle[] = [
  {
    icon: Rocket,
    title: "Ship Fast, Break Nothing",
    back: "Small, reversible increments — 13 feature modules shipped to one production platform without a rollback.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by Default",
    back: "CSRF protection, JWT auth, and encryption aren't bolted on after launch — they're in the first commit.",
  },
  {
    icon: Zap,
    title: "Real-Time First",
    back: "If a user has to refresh to see it, it isn't done. Socket.IO over stale polling, every time.",
  },
  {
    icon: Gauge,
    title: "Measure, Then Optimize",
    back: "Redis caching and query tuning cut API response times by 70% — backed by real metrics, not guesses.",
  },
];

const DRAWER_COLOURS = [RED, YELLOW, PANEL, WINE];
/** How far an open drawer slides out toward you (px). */
const OUT = 150;
/** Depth of a drawer body (px). */
const DEPTH = 170;

function Drawer({ p, i, open, onToggle }: { p: Principle; i: number; open: boolean; onToggle: (open: boolean) => void }) {
  const Icon = p.icon;
  const c = DRAWER_COLOURS[i];
  const fg = inkOn(c);
  const startY = useRef<number | null>(null);

  return (
    <motion.div
      animate={{ z: open ? OUT : 0, y: open ? 6 : 0 }}
      transition={{ type: "spring", stiffness: 170, damping: 20 }}
      className="relative h-[84px] [transform-style:preserve-3d] sm:h-[96px]"
    >
      {/* drawer body: floor and sides running back into the cabinet */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 origin-bottom bg-ink-800" style={{ height: DEPTH, transform: "rotateX(90deg)" }} />
      <div aria-hidden className="absolute bottom-0 left-0 h-[70%] origin-left bg-ink-700" style={{ width: DEPTH, transform: "rotateY(90deg)" }} />
      <div aria-hidden className="absolute bottom-0 right-0 h-[70%] origin-right bg-ink-700" style={{ width: DEPTH, transform: "rotateY(-90deg)" }} />

      {/* the index card filed inside: it stands up out of the drawer when it opens */}
      <motion.div
        aria-hidden
        initial={false}
        animate={{ y: open ? "-78%" : "0%", opacity: open ? 1 : 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 18, delay: open ? 0.12 : 0, opacity: { duration: 0.2, delay: open ? 0.08 : 0.15 } }}
        className="absolute inset-x-[7%] bottom-[10%] flex h-[150%] flex-col justify-start rounded-t-lg border-2 border-ink-950 bg-paper p-3 text-ink-950 [&_*]:![text-shadow:none]"
        style={{ transform: "translateZ(-40px)" }}
      >
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.25em]" style={{ color: c === CREAM ? RED : c === YELLOW ? INK : c }}>
          Rule {String(i + 1).padStart(2, "0")}
        </span>
        <span className="mt-1 text-[11px] leading-snug sm:text-xs">{p.back}</span>
      </motion.div>

      {/* drawer front */}
      <button
        type="button"
        data-tour={`principle-${i}`}
        aria-expanded={open}
        aria-label={`${p.title}. ${p.back}`}
        onClick={() => onToggle(!open)}
        onPointerDown={(e) => (startY.current = e.clientY)}
        onPointerMove={(e) => {
          if (startY.current === null) return;
          const dy = e.clientY - startY.current;
          // pull down to open, push up to close
          if (dy > 26 && !open) onToggle(true);
          if (dy < -26 && open) onToggle(false);
        }}
        onPointerUp={() => (startY.current = null)}
        onPointerLeave={() => (startY.current = null)}
        data-cursor={open ? "Close" : "Pull"}
        className="absolute inset-0 flex items-center gap-4 border-[3px] border-ink-950 px-5 text-left shadow-[inset_0_-6px_0_rgba(0,0,0,0.18)]"
        style={{ background: c, color: fg, transform: "translateZ(1px)" }}
      >
        <Icon size={24} className="shrink-0" />
        <span className="font-display text-xl leading-none tracking-[0.02em] sm:text-2xl">{p.title}</span>
        {/* handle */}
        <span aria-hidden className="ml-auto h-3 w-14 shrink-0 rounded-full border-2 border-current bg-black/15" />
      </button>
    </motion.div>
  );
}

export default function Approach() {
  const [open, setOpen] = useState<number | null>(0);
  const cur = open ?? 0;

  return (
    <section id="approach" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="06"
        kicker="Approach"
        title="Field"
        accent="manual."
        description="Four rules that hold no matter what's being built, kept on file. Pull a drawer out to read it."
      />

      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
        <div data-tour="approach-cabinet" className="min-w-0 pt-28 [perspective:1300px] [perspective-origin:50%_-30%] sm:pt-32">
          <div className="mx-auto w-[88%] max-w-[340px] [transform:rotateX(8deg)_rotateY(-8deg)] [transform-style:preserve-3d] sm:w-full sm:max-w-[420px] sm:[transform:rotateX(8deg)_rotateY(-16deg)]">
            {/* cabinet: a solid carcass with the drawers set into it */}
            <div className="relative rounded-xl border-[3px] border-ink-950 bg-ink-900 p-3 shadow-[14px_14px_0_#e0213f] [transform-style:preserve-3d]">
              <div className="flex flex-col gap-3 [transform-style:preserve-3d]">
                {principles.map((p, i) => (
                  <Drawer key={p.title} p={p} i={i} open={open === i} onToggle={(o) => setOpen(o ? i : null)} />
                ))}
              </div>
            </div>
            <div aria-hidden className="mx-auto mt-0 h-4 w-[92%] rounded-b-md bg-ink-950" />
          </div>
          <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-mist">
            <span className="text-web-champagne">✦</span> Tap a drawer or pull it down
          </p>
        </div>

        <motion.div
          key={cur}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-3xl border-[3px] bg-ink-900 p-7 sm:p-9"
          style={{ borderColor: onDark(DRAWER_COLOURS[cur]), boxShadow: `10px 10px 0 ${onDark(DRAWER_COLOURS[cur])}` }}
        >
          <span className="font-hero text-6xl font-black leading-none" style={{ color: onDark(DRAWER_COLOURS[cur]) }}>
            {String(cur + 1).padStart(2, "0")}
          </span>
          <h3 className="mt-4 font-display text-4xl tracking-[0.02em] text-paper">{principles[cur].title}</h3>
          <p className="mt-4 text-base leading-relaxed text-mist">{principles[cur].back}</p>
        </motion.div>
      </div>
    </section>
  );
}
