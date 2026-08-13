import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MapPin } from "lucide-react";
import { experience } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";

gsap.registerPlugin(ScrollTrigger);

export default function Experience() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sectionRef.current || !lineRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        lineRef.current,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            end: "bottom 85%",
            scrub: 0.6,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="relative mx-auto max-w-4xl px-5 py-28 sm:px-8"
    >
      <SectionHeading
        issue="03"
        title="Mission Log"
        description="Every mission, logged. Every system, shipped."
      />

      <div className="relative pl-9 sm:pl-14">
        <div
          ref={lineRef}
          className="absolute left-[6px] top-2 bottom-2 w-[2px] origin-top bg-gradient-to-b from-web-red via-web-cyan to-web-blue sm:left-[10px]"
        />

        <div className="flex flex-col gap-14">
          {experience.map((item, i) => (
            <motion.div
              key={item.role + item.period}
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="relative"
            >
              <span className="absolute -left-9 top-1.5 h-4 w-4 rounded-full border-2 border-web-red bg-ink-950 shadow-glow-sm sm:-left-[3.25rem]" />

              <div className="comic-panel p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl text-paper">{item.role}</h3>
                  <span className="font-mono text-xs uppercase tracking-widest text-web-cyan">
                    {item.period}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-widest text-paper/50">
                  <span>{item.company}</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={12} /> {item.location}
                  </span>
                </div>
                <p className="mt-3 text-sm text-paper/60">{item.blurb}</p>
                <ul className="mt-5 space-y-2.5">
                  {item.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-3 text-sm text-paper/80">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-web-red" />
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
