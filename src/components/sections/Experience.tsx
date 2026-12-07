import { useEffect, useRef } from "react";
import { motion, Variants } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MapPin } from "lucide-react";
import { experience } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import TiltCard from "../ui/TiltCard";
import CollideItem from "../ui/CollideItem";

gsap.registerPlugin(ScrollTrigger);

const bulletListVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } },
};

const bulletVariants: Variants = {
  hidden: { opacity: 0, rotateX: -50, x: -8 },
  visible: {
    opacity: 1,
    rotateX: 0,
    x: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
};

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
      className="relative mx-auto max-w-5xl overflow-x-clip px-5 py-32 sm:px-8"
    >
      <SectionHeading
        index="04"
        kicker="Experience"
        title="Mission"
        accent="log."
        description="Every mission logged, every system shipped."
      />

      <div className="relative pl-9 sm:pl-14">
        <div
          ref={lineRef}
          className="absolute left-[6px] top-2 bottom-2 w-[2px] origin-top bg-gradient-to-b from-web-gold via-web-champagne to-web-gold sm:left-[10px]"
        />

        <div className="flex flex-col gap-14">
          {experience.map((item, i) => (
            <motion.div
              key={item.role + item.period}
              data-tour={`job-${i}`}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={{
                hidden: { opacity: 0, x: 40, rotateY: -25 },
                visible: {
                  opacity: 1,
                  x: 0,
                  rotateY: 0,
                  transition: { duration: 0.7, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] },
                },
              }}
              style={{ transformPerspective: 1400, transformOrigin: "left center" }}
              className="relative"
            >
              <span className="absolute -left-9 top-1.5 h-4 w-4 sm:-left-[3.25rem]" style={{ perspective: 400 }}>
                <motion.span
                  initial={{ scale: 0.5, rotateX: 0, opacity: 0.9 }}
                  whileInView={{ scale: 2.4, rotateX: 220, opacity: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 1.1, delay: i * 0.1 + 0.25, ease: "easeOut" }}
                  className="absolute inset-0 rounded-full border-2 border-web-champagne"
                />
                <span className="relative block h-4 w-4 rounded-full border-2 border-web-gold bg-ink-950 shadow-[0_0_14px_rgba(230,48,39,0.8)]" />
              </span>

              <CollideItem solo accent={["#e63027", "#1f4bff", "#ffc700"][i % 3]}>
              <TiltCard accent={["#e63027", "#1f4bff", "#ffc700"][i % 3]} className="p-6 sm:p-8" max={5}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-semibold tracking-[0.02em] text-paper sm:text-3xl">{item.role}</h3>
                  <span className="font-mono text-xs uppercase tracking-widest text-web-champagne">
                    {item.period}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-widest text-mist">
                  <span className="font-sans text-base font-semibold normal-case tracking-normal text-paper">{item.company}</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={12} /> {item.location}
                  </span>
                </div>
                <p className="mt-3 text-sm text-mist">{item.blurb}</p>
                <motion.ul variants={bulletListVariants} className="mt-5 space-y-2.5">
                  {item.bullets.map((bullet) => (
                    <motion.li
                      key={bullet}
                      variants={bulletVariants}
                      style={{ transformPerspective: 500 }}
                      className="flex gap-3 text-sm text-mist"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-web-gold" />
                      {bullet}
                    </motion.li>
                  ))}
                </motion.ul>
              </TiltCard>
              </CollideItem>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
