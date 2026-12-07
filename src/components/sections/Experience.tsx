import { useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { MapPin } from "lucide-react";
import { CAREER_START, experience, ExperienceItem } from "../../data/resume";
import FlipClock from "../ui/FlipClock";
import SectionHeading from "../ui/SectionHeading";
import { inkOn, PRIMARIES } from "../../lib/palette";

const colourOf = (i: number) => PRIMARIES[i % PRIMARIES.length];

/** How far (px) or how fast (px/s) a card must be thrown to leave the stack. */
const THROW_DISTANCE = 110;
const THROW_SPEED = 450;

function JobCard({ item, i, depth, top, onThrown }: { item: ExperienceItem; i: number; depth: number; top: boolean; onThrown: () => void }) {
  const c = colourOf(i);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-18, 0, 18]);
  const lift = useTransform(x, (v) => Math.min(1, Math.abs(v) / THROW_DISTANCE));
  const shadow = useTransform(lift, (l) => `${10 + l * 14}px ${10 + l * 14}px 0 ${c}`);

  const throwAway = (dir: number) => {
    animate(x, dir * 900, { duration: 0.35, ease: [0.4, 0, 1, 1] }).then(() => {
      onThrown();
      x.jump(0);
    });
  };

  return (
    <motion.article
      data-tour={`job-${i}`}
      drag={top ? "x" : false}
      dragSnapToOrigin
      dragElastic={0.9}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > THROW_DISTANCE || Math.abs(info.velocity.x) > THROW_SPEED) {
          throwAway(Math.sign(info.offset.x || info.velocity.x));
        }
      }}
      animate={{
        y: depth * 18,
        scale: 1 - depth * 0.05,
        rotateZ: depth === 0 ? 0 : (depth % 2 ? -1 : 1) * (2 + depth),
        z: -depth * 60,
        opacity: depth > 3 ? 0 : 1,
      }}
      transition={{ type: "spring", stiffness: 220, damping: 24 }}
      style={{ x, rotate, boxShadow: shadow, zIndex: 50 - depth, borderColor: c, touchAction: "pan-y" }}
      className={`relative rounded-3xl border-[3px] bg-ink-900 p-6 [grid-area:stack] sm:p-8 ${top ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
      data-cursor={top ? "Throw" : undefined}
    >
      {/* coloured file tab */}
      <span
        className="absolute -top-[3px] right-8 rounded-b-xl px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest"
        style={{ background: c, color: inkOn(c) }}
      >
        File {String(i + 1).padStart(2, "0")}
      </span>
      <div className="flex flex-wrap items-baseline justify-between gap-2 pr-24">
        <h3 className="font-display text-3xl tracking-[0.02em] text-paper sm:text-4xl">{item.role}</h3>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-widest text-mist">
        <span className="font-sans text-base font-semibold normal-case tracking-normal text-paper">{item.company}</span>
        <span className="flex items-center gap-1">
          <MapPin size={12} /> {item.location}
        </span>
        <span style={{ color: c }}>{item.period}</span>
      </div>
      <p className="mt-3 text-sm text-mist">{item.blurb}</p>
      <ul className="mt-5 space-y-2.5">
        {item.bullets.map((bullet) => (
          <li key={bullet} className="flex gap-3 text-sm text-paper/90">
            <span className="mt-1.5 h-2 w-2 shrink-0" style={{ background: c }} />
            {bullet}
          </li>
        ))}
      </ul>
    </motion.article>
  );
}

export default function Experience() {
  // Order of the stack: the first entry is on top.
  const [order, setOrder] = useState(() => experience.map((_, i) => i));
  const next = () => setOrder((o) => [...o.slice(1), o[0]]);
  const top = order[0];

  return (
    <section id="experience" className="relative mx-auto max-w-5xl overflow-x-clip px-5 py-32 sm:px-8">
      <SectionHeading
        index="04"
        kicker="Experience"
        title="Mission"
        accent="log."
        description="Every mission on file. Throw the top card aside to read the next one."
      />

      <div data-tour="job-clock" className="mb-16 rounded-3xl border border-ink-700 bg-ink-950/70 px-4 py-8 sm:px-8">
        <FlipClock from={CAREER_START} caption="On the job since Sep 2023" />
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-mist">
          <span className="text-web-champagne">✦</span> Drag the card sideways and let go
        </p>
        <div className="flex items-center gap-3">
          <span className="whitespace-nowrap font-mono text-xs uppercase tracking-[0.3em] text-mist">
            <span className="text-paper">{String(top + 1).padStart(2, "0")}</span> / {String(experience.length).padStart(2, "0")}
          </span>
          <button type="button" onClick={next} data-tour="job-next" className="seg whitespace-nowrap !px-4 !py-2">
            Next file →
          </button>
        </div>
      </div>

      <div className="grid [grid-template-areas:'stack'] [perspective:1400px] [transform-style:preserve-3d]">
        {experience.map((item, i) => (
          <JobCard key={item.role + item.period} item={item} i={i} depth={order.indexOf(i)} top={order[0] === i} onThrown={next} />
        ))}
      </div>
    </section>
  );
}
