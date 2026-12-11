import { createElement, Fragment, useEffect, useLayoutEffect, useMemo, useRef, type ElementType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { splitText } from "./split";

gsap.registerPlugin(ScrollTrigger);

type Props = {
  text: string;
  as?: ElementType;
  by?: "words" | "chars";
  /** Seconds between pieces. */
  stagger?: number;
  className?: string;
  /** Set to drive the animation yourself instead of on scroll: false holds it hidden, true plays it. */
  play?: boolean;
  /** With play: jump straight to the end. */
  instant?: boolean;
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A line that arrives word by word out of a soft blur, and leaves the same way. */
export default function AnimatedText({ text, as = "p", by = "words", stagger = 0.06, className, play, instant = false }: Props) {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const pieces = useMemo(() => splitText(text, by), [text, by]);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const scrollTrigger = { trigger: el, start: "top 90%", toggleActions: "play none none reverse" };
      const driven = play !== undefined;
      const when = driven ? { paused: true } : { scrollTrigger };
      const drive = (t: gsap.core.Animation) => {
        if (!driven) return;
        if (!play) t.progress(0).pause();
        else if (instant) t.progress(1).pause();
        else t.play(0);
      };
      if (reduced) {
        drive(gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none", ...when }));
        return;
      }
      const tw = gsap.from(el.querySelectorAll(".t-anim-word"), {
        opacity: 0,
        y: 12,
        filter: "blur(6px)",
        duration: 0.7,
        ease: "power3.out",
        stagger,
        ...when,
      });
      drive(tw);
    }, el);
    return () => ctx.revert();
  }, [reduced, stagger, text, by, play, instant]);

  return createElement(
    as,
    { ref: root, className },
    <span className="sr-only">{text}</span>,
    <span aria-hidden="true">
      {pieces.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && by === "words" && " "}
          <span className="t-anim-word">{p}</span>
        </Fragment>
      ))}
    </span>,
  );
}
