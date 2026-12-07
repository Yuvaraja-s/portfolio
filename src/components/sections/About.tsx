import { useState } from "react";
import { motion } from "framer-motion";
import { profile, stats } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import DepthCard from "../ui/DepthCard";
import StatCounter from "../ui/StatCounter";
import TiltCard from "../ui/TiltCard";
import GravityGrid from "../ui/GravityGrid";
import Reveal from "../ui/Reveal";
import StretchFace, { type FaceMood } from "../ui/StretchFace";

export default function About() {
  const [mood, setMood] = useState<FaceMood>({ label: "chill", patience: 100, pulls: 0 });
  return (
    <section id="about" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="01"
        kicker="About"
        title="Built end"
        accent="to end."
        description="Every hero has an origin story. Mine runs from mechanical engineering to production Web3 systems."
      />

      <div className="grid gap-10 md:grid-cols-[minmax(0,340px)_1fr] md:items-center">
        <DepthCard side={-1}>
        <motion.div
          initial={{ opacity: 0, rotateY: 55, z: -200 }}
          whileInView={{ opacity: 1, rotateY: -6, z: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformPerspective: 1400, transformOrigin: "right center" }}
          data-tour="about-photo"
          className="mx-auto w-full max-w-xs"
        >
          <TiltCard accent="#e6c27a" className="p-2.5" max={12}>
            <div className="relative overflow-hidden rounded-[1.1rem]">
              <StretchFace
                src={profile.photoUrl}
                alt={profile.name}
                className="aspect-[758/900] w-full"
                onMood={setMood}
              />
              {/* Handwritten nudge until the first pull. */}
              <p
                className={`pointer-events-none absolute right-3 top-3 rotate-6 font-serif text-sm italic text-paper transition-all duration-500 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)] ${
                  mood.pulls ? "translate-y-2 opacity-0" : ""
                }`}
              >
                pull my face ↙
              </p>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent" />
              <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-semibold leading-none">{profile.first}</p>
                  <p className="font-display text-base font-light leading-tight tracking-[0.04em] text-mist">{profile.last}</p>
                </div>
                {/* Mood readout: what he thinks of being pulled, and how much patience is left. */}
                <div aria-live="polite" className="w-28 text-right">
                  <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-mist">Mood</p>
                  <p className="truncate font-display text-sm leading-tight text-web-champagne">{mood.label}</p>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full transition-[width] duration-150"
                      style={{ width: `${mood.patience}%`, background: `color-mix(in oklab, #d5a84b ${mood.patience}%, #e8412c)` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </TiltCard>
        </motion.div>
        </DepthCard>

        <DepthCard side={1}>
        <Reveal delay={0.15}>
          <div className="glass p-7 sm:p-10">
            <p className="text-balance text-base leading-relaxed text-mist sm:text-lg">{profile.summary}</p>
            <p className="mt-5 text-sm text-mist">
              Currently building <span className="text-web-champagne">production Web3 and AI systems</span> at Thai
              Green Power Solutions, Coimbatore.
            </p>
            <div data-tour="about-stats" className="mt-8">
              <GravityGrid className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {stats.map((s) => (
                  <StatCounter key={s.label} value={s.value} label={s.label} />
                ))}
              </GravityGrid>
            </div>
          </div>
        </Reveal>
        </DepthCard>
      </div>
    </section>
  );
}
