import { motion } from "framer-motion";
import { Bot, Box, Gauge, Layers, LucideIcon, ShieldCheck, Wallet } from "lucide-react";
import { services } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import TiltCard from "../ui/TiltCard";
import CollideItem from "../ui/CollideItem";

const icons: Record<string, LucideIcon> = {
  fullstack: Layers,
  web3: Wallet,
  security: ShieldCheck,
  perf: Gauge,
  ai: Bot,
  "3d": Box,
};

const accents = ["#e4123a", "#e4123a", "#e4123a", "#1f6fff", "#4de3ff", "#1f6fff"];

/** Floating service cards; each card is a multilayer parallax stack (icon, title, copy and tags at different depths). */
export default function Services() {
  return (
    <section id="services" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="02"
        kicker="Services"
        title="What I"
        accent="build."
        description="Six things I'm hired for, each one shipped to production more than once."
      />

      <div data-collide-grid className="grid gap-6 [perspective:1600px] sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service, i) => {
          const Icon = icons[service.key] ?? Layers;
          const accent = accents[i % accents.length];
          return (
            <CollideItem key={service.key} accent={accent}>
            <motion.div
              data-tour={`service-${i}`}
              initial={{ opacity: 0, y: 80, rotateX: 35, z: -120 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0, z: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 1.1, delay: (i % 3) * 0.12, ease: [0.16, 1, 0.3, 1] }}
              className={i % 3 === 1 ? "lg:translate-y-10" : ""}
            >
              <div
                className="animate-hover"
                style={{ animationDelay: `${-i * 1.3}s`, animationDuration: `${6 + (i % 3)}s` }}
              >
                <TiltCard accent={accent} className="h-full p-7" max={12} magnet={12}>
                  <div className="flex items-start justify-between [transform-style:preserve-3d] [transform:translateZ(30px)]">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.7)] [transform:translateZ(40px)]"
                      style={{ background: `linear-gradient(140deg, ${accent}40, transparent)` }}
                    >
                      <Icon size={22} style={{ color: accent }} />
                    </span>
                    <span className="font-serif text-3xl italic text-paper/78 [transform:translateZ(-10px)]">0{i + 1}</span>
                  </div>
                  <h3 className="mt-8 font-display text-2xl font-semibold tracking-tight text-paper [transform:translateZ(45px)]">
                    {service.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-paper/82 [transform:translateZ(25px)]">{service.copy}</p>
                  <div className="mt-6 flex flex-wrap gap-2 [transform:translateZ(35px)]">
                    {service.tags.map((t) => (
                      <span key={t} className="chip">
                        {t}
                      </span>
                    ))}
                  </div>
                </TiltCard>
              </div>
            </motion.div>
            </CollideItem>
          );
        })}
      </div>
    </section>
  );
}
