import { Gauge, type LucideIcon, Rocket, ShieldCheck, Zap } from "lucide-react";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";
import { principles } from "../../data/resume";
import "./origin.css";

/** One icon per Field Manual rule, in order. */
const ICONS: LucideIcon[] = [Rocket, ShieldCheck, Zap, Gauge];

/** Chapter 02, second half: four rules I hold to on every build, as four numbered cards. */
export default function Approach() {
  return (
    <section id="approach" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeading id="approach" title="Field Manual" caption="Four rules that hold no matter what's being built." />

      <div className="grid gap-4 sm:grid-cols-2">
        {principles.map((p, i) => {
          const Icon = ICONS[i];
          return (
            <Reveal key={p.title} delay={(i % 2) * 0.06}>
              <article data-tour={`principle-${i}`} className="origin-panel h-full p-7 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="t-hud t-accent">{String(i + 1).padStart(2, "0")}</span>
                  <Icon size={20} strokeWidth={1.6} className="text-[color:var(--c-steel)]" />
                </div>
                <h3 className="t-section mt-6 !text-[clamp(1.4rem,2.2vw,1.85rem)]">{p.title}</h3>
                <p className="t-body mt-3">{p.back}</p>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
