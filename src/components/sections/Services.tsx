import { Bot, Box, Gauge, Layers, type LucideIcon, ShieldCheck, Wallet } from "lucide-react";
import { services } from "../../data/resume";
import ChapterHeading from "../ui/ChapterHeading";
import Reveal from "../ui/Reveal";
import ChapterHeader from "../type/ChapterHeader";
import { chapterOfSection } from "../../worlds/city/chapters";

const icons: Record<string, LucideIcon> = {
  fullstack: Layers,
  web3: Wallet,
  security: ShieldCheck,
  perf: Gauge,
  ai: Bot,
  "3d": Box,
};

/** Six things I'm hired for, as six quiet cards. */
export default function Services() {
  return (
    <section id="services" className="relative mx-auto max-w-6xl px-5 py-32 sm:px-8">
      <ChapterHeader chapter={chapterOfSection("services")} />
      <ChapterHeading id="services" title="What I Build" caption="Six things I'm hired for." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s, i) => {
          const Icon = icons[s.key] ?? Layers;
          return (
            <Reveal key={s.key} delay={(i % 3) * 0.06}>
              <article data-tour={`service-${i}`} className="glass flex h-full flex-col p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <Icon size={20} className="text-web-champagne" strokeWidth={1.6} />
                  <span className="font-mono text-[11px] text-mist">0{i + 1}</span>
                </div>
                <h3 className="mt-6 font-display text-xl text-paper">{s.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-mist">{s.copy}</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {s.tags.map((t) => (
                    <li key={t} className="chip">
                      {t}
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
