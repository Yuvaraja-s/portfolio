import { useState } from "react";
import { motion } from "framer-motion";
import { Gauge, LucideIcon, Rocket, ShieldCheck, Zap } from "lucide-react";
import SectionHeading from "../ui/SectionHeading";
import DepthCard from "../ui/DepthCard";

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

function FlipCard({ icon: Icon, title, back, index }: Principle & { index: number }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      onClick={() => setFlipped((f) => !f)}
      onMouseEnter={() => setFlipped(true)}
      onMouseLeave={() => setFlipped(false)}
      onFocus={() => setFlipped(true)}
      onBlur={() => setFlipped(false)}
      aria-pressed={flipped}
      data-tour={`principle-${index}`}
      aria-label={`${title}. ${back}`}
      data-cursor-hover
      className="relative h-56 w-full cursor-pointer text-left [perspective:1200px]"
    >
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden
        className="relative h-full w-full [transform-style:preserve-3d]"
      >
        <div className="glass absolute inset-0 flex flex-col items-start justify-between p-6 text-left [backface-visibility:hidden]">
          <Icon size={26} className="text-web-champagne" />
          <h3 className="font-display text-xl font-semibold leading-tight tracking-[0.02em] text-paper">{title}</h3>
          <span className="font-mono text-[10px] uppercase tracking-widest text-mist">
            Tap to flip
          </span>
        </div>
        <div
          style={{
            transform: "rotateY(180deg)",
            background: "linear-gradient(140deg, rgba(213,168,75,0.22), rgba(213,168,75,0.12))",
          }}
          className="glass absolute inset-0 flex items-center justify-center p-6 text-center [backface-visibility:hidden]"
        >
          <p className="text-sm leading-relaxed text-mist">{back}</p>
        </div>
      </motion.div>
    </motion.button>
  );
}

export default function Approach() {
  return (
    <section id="approach" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="06"
        kicker="Approach"
        title="Field"
        accent="manual."
        description="Four rules that hold no matter what's being built. Hover or tap a card to flip it."
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {principles.map((principle, i) => (
          <DepthCard key={principle.title} side={i % 2 === 0 ? -1 : 1}>
            <FlipCard {...principle} index={i} />
          </DepthCard>
        ))}
      </div>
    </section>
  );
}
