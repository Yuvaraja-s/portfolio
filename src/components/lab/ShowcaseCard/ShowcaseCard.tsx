import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { labProjects, labShots, type LabProject, type LabShot } from "../demo";
import { useLabReducedMotion } from "../shared/motion";
import { blurStack } from "./blurStack";
import s from "./ShowcaseCard.module.css";

const LAYERS = blurStack(4, 16);

/** The mask for one blur layer: fades in over its first quarter-band, out at its end (the last one runs to the edge). */
function maskFor(from: number, to: number): string {
  const mid = Math.min(to, from + 0.25) * 100;
  const end = to >= 1 ? "black 100%" : `transparent ${to * 100}%`;
  return `linear-gradient(to bottom, transparent ${from * 100}%, black ${mid}%, ${end})`;
}

const KIND: Record<LabProject["kind"], string> = { professional: "Professional", "open-source": "Open source" };

/**
 * A project card with a progressive blur under its title. Click it (or press
 * Enter) and it grows into a summary whose lines come into focus one by one.
 */
/** What the card shows: a kicker and title on its face; a meta line, chips and a description in its summary. */
export type Showcase = { title: string; kicker: string; meta: string; chips: string[]; chipsLabel: string; description: string };

const showcaseOf = (p: LabProject): Showcase => ({
  title: p.title,
  kicker: KIND[p.kind],
  meta: `${KIND[p.kind]} · ${p.period}`,
  chips: p.stack,
  chipsLabel: "Stack",
  description: p.description,
});

export default function ShowcaseCard({ project = labProjects[0], item, image = labShots[11] }: { project?: LabProject; item?: Showcase; image?: LabShot }) {
  const card = item ?? showcaseOf(project);
  const [open, setOpen] = useState(false);
  const reduced = useLabReducedMotion();
  const imgId = useId();
  const face = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  // Focus follows the card: into the summary on open, back to the card on close.
  useEffect(() => {
    if (open) close.current?.focus({ preventScroll: true });
    else if (wasOpen.current) face.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  // Esc closes.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // The summary's lines come into focus one after another.
  useLayoutEffect(() => {
    if (!open || reduced || !body.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-in]",
        { opacity: 0, filter: "blur(8px)", y: 10 },
        { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.55, ease: "power2.out", stagger: 0.07, delay: 0.18, clearProps: "filter,transform" }
      );
    }, body);
    return () => ctx.revert();
  }, [open, reduced]);

  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 240, damping: 30 };

  return (
    <div className={s.root} data-open={open || undefined}>
      <figure className={s.figure}>
        <motion.div layout transition={spring} className={open ? s.cardOpen : s.card} style={{ borderRadius: 22 }}>
          {!open ? (
            <button ref={face} type="button" className={s.face} onClick={() => setOpen(true)} aria-expanded={false} aria-label={`${card.title}: open the summary`}>
              <motion.img layoutId={imgId} transition={spring} src={image.src} alt="" className={s.img} draggable={false} />
              <span className={s.foot} aria-hidden>
                {LAYERS.map((l) => (
                  <span
                    key={l.blur}
                    className={s.layer}
                    style={{ backdropFilter: `blur(${l.blur}px)`, WebkitBackdropFilter: `blur(${l.blur}px)`, maskImage: maskFor(l.from, l.to), WebkitMaskImage: maskFor(l.from, l.to) }}
                  />
                ))}
              </span>
              <motion.span layout="position" transition={spring} className={s.title}>
                <span className={s.kicker}>{card.kicker}</span>
                {card.title}
              </motion.span>
            </button>
          ) : (
            <div className={s.panel} role="group" aria-label={card.title}>
              <motion.img layoutId={imgId} transition={spring} src={image.src} alt="" className={s.imgOpen} draggable={false} />
              <motion.div layout="position" transition={spring} ref={body} className={s.body}>
                <h3 data-in className={s.heading}>{card.title}</h3>
                <p data-in className={s.meta}>
                  {card.meta}
                </p>
                <ul data-in className={s.chips} aria-label={card.chipsLabel}>
                  {card.chips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p data-in className={s.desc}>{card.description}</p>
              </motion.div>
              <button ref={close} type="button" className={`${s.close} hit`} onClick={() => setOpen(false)} aria-label="Close the summary">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}
        </motion.div>
        <figcaption className={s.caption}>{image.caption}</figcaption>
      </figure>
    </div>
  );
}
