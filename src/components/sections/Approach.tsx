import { Gauge, type LucideIcon, Rocket, ShieldCheck, Zap } from "lucide-react";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";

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

/** Four rules I hold to on every build, as four numbered cards. */
export default function Approach() {
  return (
    <section id="approach" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeading id="approach" title="Field Manual" caption="Four rules that hold no matter what's being built." />

      <div className="grid gap-4 sm:grid-cols-2">
        {principles.map((p, i) => (
          <Reveal key={p.title} delay={(i % 2) * 0.06}>
            <article data-tour={`principle-${i}`} className="glass h-full p-7 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm text-web-champagne">{String(i + 1).padStart(2, "0")}</span>
                <p.icon size={20} strokeWidth={1.6} className="text-mist" />
              </div>
              <h3 className="mt-6 font-display text-2xl text-paper">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-mist sm:text-base">{p.back}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
