import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useSpring } from "framer-motion";
import { profile, stats, yearsExperience } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import Reveal from "../ui/Reveal";
import { CREAM, inkOn, ORANGE, RED, YELLOW } from "../../lib/palette";

/* ------------------------------------------------------------------ */
/* ID card: grab it and spin it round to read the back.                */
/* ------------------------------------------------------------------ */

function IdCard() {
  const turn = useMotionValue(-8);
  const rotateY = useSpring(turn, { stiffness: 90, damping: 14 });
  const drag = useRef<{ x: number; start: number; samples: { x: number; t: number }[] } | null>(null);
  const [back, setBack] = useState(false);

  const settle = (v: number) => {
    // Carry the release speed on, then land square on a face.
    // Momentum is capped at one extra face, so a flick turns it over rather than all the way round.
    const carry = Math.max(-180, Math.min(180, v * 110));
    const to = Math.round((turn.get() + carry) / 180) * 180;
    turn.set(to);
    setBack(Math.abs(Math.round(to / 180)) % 2 === 1);
  };

  return (
    <div className="mx-auto w-full max-w-[300px] [perspective:1200px]">
      <motion.div
        data-tour="about-photo"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, start: turn.get(), samples: [{ x: e.clientX, t: e.timeStamp }] };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          turn.set(d.start + (e.clientX - d.x) * 0.7);
          d.samples.push({ x: e.clientX, t: e.timeStamp });
          if (d.samples.length > 6) d.samples.shift();
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          if (Math.abs(e.clientX - d.x) < 5) {
            // a tap turns it over
            turn.set(Math.round(turn.get() / 180) * 180 + 180);
            setBack((b) => !b);
            return;
          }
          const first = d.samples.find((s) => e.timeStamp - s.t < 120) ?? d.samples[0];
          settle(((e.clientX - first.x) / Math.max(16, e.timeStamp - first.t)) * 0.7);
        }}
        onPointerCancel={() => {
          drag.current = null;
          settle(0);
        }}
        style={{ rotateY }}
        data-cursor="Spin"
        aria-label={back ? "ID card, back. Tap to turn over." : "ID card, front. Tap to turn over."}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            turn.set(Math.round(turn.get() / 180) * 180 + 180);
            setBack((b) => !b);
          }
        }}
        className="relative aspect-[3/4] w-full cursor-grab touch-pan-y select-none [transform-style:preserve-3d] active:cursor-grabbing"
      >
        {/* front: the photo */}
        <div className="absolute inset-0 rounded-2xl border-[4px] border-ink-950 bg-paper p-3 shadow-[10px_10px_0_#ffc700] [backface-visibility:hidden]">
          <div className="relative h-[82%] overflow-hidden rounded-lg border-[3px] border-ink-950">
            <img src={profile.photoUrl} alt={profile.name} draggable={false} className="h-full w-full object-cover" loading="lazy" decoding="async" />
            <span className="absolute left-2 top-2 rounded-full bg-web-red px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-white">
              ID · 001
            </span>
          </div>
          <div className="flex h-[18%] items-center justify-between px-1 text-ink-950">
            <div>
              <p className="font-display text-2xl leading-none">{profile.first}</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.3em]">{profile.last}</p>
            </div>
            <span className="h-8 w-8 rounded-full bg-web-red" />
          </div>
        </div>

        {/* back: the facts */}
        <div
          className="absolute inset-0 flex flex-col rounded-2xl border-[4px] border-ink-950 bg-web-yellow p-5 text-ink-950 shadow-[-10px_10px_0_#e63027] [backface-visibility:hidden]"
          style={{ transform: "rotateY(180deg)" }}
        >
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.3em]">Field notes</p>
          <p className="mt-2 font-display text-3xl leading-none">{profile.title}</p>
          <dl className="mt-4 space-y-2.5 text-sm">
            {[
              ["Stack", profile.subtitle],
              ["Shipping", `${yearsExperience}+ years in production`],
              ["Trained as", "Mechanical engineer"],
              ["Based in", "Coimbatore, India"],
              ["Now", "Web3 + AI at Thai Green Power"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b-2 border-ink-950/20 pb-1.5">
                <dt className="font-mono text-[10px] uppercase tracking-widest">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <span className="mt-auto inline-block w-fit -rotate-6 rounded-md border-[3px] border-web-red px-3 py-1 font-display text-xl text-web-red">
            Built end to end
          </span>
        </div>
      </motion.div>
      <p className="mt-6 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-mist">
        <span className="text-web-champagne">✦</span> Spin the card · {back ? "back" : "front"}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stats as chunky keycaps: press one and its readout comes up.        */
/* ------------------------------------------------------------------ */

const KEY_COLOURS = [RED, YELLOW, ORANGE, CREAM];

function useCount(value: string, run: number) {
  const m = value.match(/^(\d+)(.*)$/);
  const target = m ? Number(m[1]) : null;
  const [n, setN] = useState(target === null ? value : "0");
  useEffect(() => {
    if (target === null || run === 0) return;
    const c = animate(0, target, { duration: 0.9, ease: "easeOut", onUpdate: (v) => setN(String(Math.round(v))) });
    return () => c.stop();
  }, [run, target]);
  return { n, suffix: m ? m[2] : "" };
}

function Keycap({ value, i, active, run, onPress }: { value: string; i: number; active: boolean; run: number; onPress: () => void }) {
  const c = KEY_COLOURS[i];
  const side = `color-mix(in srgb, ${c} 62%, #000)`;
  const [down, setDown] = useState(false);
  const { n, suffix } = useCount(value, run);

  return (
    <button
      type="button"
      aria-pressed={active}
      onPointerDown={() => setDown(true)}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onClick={onPress}
      data-cursor="Press"
      className="group relative pb-3 text-left"
    >
      <span
        className="relative block rounded-2xl border-[3px] border-ink-950 px-4 pb-4 pt-3 transition-transform duration-75"
        style={{
          background: c,
          color: inkOn(c),
          transform: `translateY(${down ? 10 : active ? 4 : 0}px)`,
          boxShadow: down
            ? `0 2px 0 ${side}, 0 2px 0 3px #0a0a0a`
            : `0 ${active ? 8 : 12}px 0 ${side}, 0 ${active ? 8 : 12}px 0 3px #0a0a0a, 0 22px 24px -8px rgba(0,0,0,0.8)`,
        }}
      >
        <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.3em] opacity-70">Key {i + 1}</span>
        <span className="mt-1 block font-hero text-4xl font-black leading-none sm:text-5xl">
          {n}
          <span className="text-2xl sm:text-3xl">{suffix}</span>
        </span>
      </span>
    </button>
  );
}

function StatKeys() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-80px" });
  const [active, setActive] = useState(0);
  // Each key counts up when it first comes into view, and again whenever it is pressed.
  const [runs, setRuns] = useState(() => stats.map(() => 0));
  useEffect(() => {
    if (seen) setRuns((r) => r.map((x) => x + 1));
  }, [seen]);

  return (
    <div ref={ref} data-tour="about-stats" className="mt-8">
      {/* readout */}
      <div className="mb-5 flex items-center gap-3 rounded-xl border-[3px] border-ink-950 bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_2px_#2e2e2e]">
        <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full" style={{ background: KEY_COLOURS[active] }} />
        <motion.p
          key={active}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-mono text-xs uppercase tracking-[0.18em] text-paper"
        >
          {stats[active].value} — {stats[active].label}
        </motion.p>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Keycap
            key={s.label}
            value={s.value}
            i={i}
            active={active === i}
            run={runs[i]}
            onPress={() => {
              setActive(i);
              setRuns((r) => r.map((x, j) => (j === i ? x + 1 : x)));
            }}
          />
        ))}
      </div>
      <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.3em] text-mist">
        <span className="text-web-champagne">✦</span> Press a key
      </p>
    </div>
  );
}

export default function About() {
  return (
    <section id="about" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="01"
        kicker="About"
        title="Built end"
        accent="to end."
        description="Every hero has an origin story. Mine runs from mechanical engineering to production Web3 systems."
      />

      <div className="grid gap-12 md:grid-cols-[minmax(0,320px)_1fr] md:items-center">
        <IdCard />

        <Reveal delay={0.15}>
          <div className="glass p-7 sm:p-10">
            <p className="text-balance text-base leading-relaxed text-mist sm:text-lg">{profile.summary}</p>
            <p className="mt-5 text-sm text-mist">
              Currently building <span className="text-web-champagne">production Web3 and AI systems</span> at Thai
              Green Power Solutions, Coimbatore.
            </p>
            <StatKeys />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
