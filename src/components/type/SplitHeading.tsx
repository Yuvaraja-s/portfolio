import { createElement, Fragment, useEffect, useLayoutEffect, useMemo, useRef, type ElementType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { splitText } from "./split";

gsap.registerPlugin(ScrollTrigger);

export type SplitEffect = "rise" | "track" | "sweep" | "glitch";

type Props = {
  /** Element to render; defaults to h2. */
  as?: ElementType;
  /** The heading; "\n" starts a new line. */
  text: string;
  by?: "chars" | "words";
  effect?: SplitEffect;
  className?: string;
  /** Extra class per line (e.g. the red last line of the hero title). */
  lineClassNames?: (string | undefined)[];
  /** Set to drive the animation yourself instead of on scroll: false holds it hidden, true plays it. */
  play?: boolean;
  /** With play: jump straight to the end (the reader skipped ahead). */
  instant?: boolean;
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * A movie-title heading: the real text stays in the page for readers and
 * search, the split letters (aria-hidden) animate once the heading scrolls
 * into view, and reverse when it scrolls back out below.
 */
export default function SplitHeading({ as = "h2", text, by = "chars", effect = "rise", className, lineClassNames, play, instant = false }: Props) {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const lines = useMemo(() => text.split("\n").map((l) => splitText(l, "words")), [text]);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const units = el.querySelectorAll<HTMLElement>(".t-split-char");
      const scrollTrigger = { trigger: el, start: "top 88%", toggleActions: "play none none reverse" };
      const driven = play !== undefined;
      const drive = (t: gsap.core.Animation) => {
        if (!driven) return;
        if (!play) t.progress(0).pause();
        else if (instant) t.progress(1).pause();
        else t.play(0);
      };
      if (reduced) {
        drive(gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none", ...(driven ? { paused: true } : { scrollTrigger }) }));
        return;
      }
      const tl = gsap.timeline(driven ? { paused: true } : { scrollTrigger });
      if (effect === "rise" || effect === "sweep") {
        tl.from(units, { yPercent: 115, duration: 0.9, ease: "power4.out", stagger: by === "chars" ? 0.028 : 0.08 });
      }
      if (effect === "track") {
        tl.from(el, { letterSpacing: "0.4em", opacity: 0, duration: 1.2, ease: "power3.out" });
      }
      if (effect === "sweep") {
        tl.fromTo(el, { "--sweep": "-120%", "--sweep-o": 1 }, { "--sweep": "120%", duration: 1.1, ease: "power2.inOut" }, 0.25);
        tl.set(el, { "--sweep-o": 0 });
      }
      if (effect === "glitch") {
        tl.from(el, { opacity: 0, duration: 0.15, ease: "none" })
          .set(el, { x: 2, textShadow: "2px 0 var(--c-red), -2px 0 var(--c-steel)" })
          .set(el, { x: -2, textShadow: "-2px 0 var(--c-red), 2px 0 var(--c-steel)" }, "+=0.08")
          .set(el, { x: 0, textShadow: "none" }, "+=0.08");
      }
      drive(tl);
    }, el);
    return () => ctx.revert();
  }, [effect, by, reduced, text, play, instant]);

  const pieces = lines.map((words, li) => (
    <span key={li} className={lineClassNames?.[li] ? `t-split-line ${lineClassNames[li]}` : "t-split-line"}>
      {words.map((word, wi) => (
        <Fragment key={wi}>
          {wi > 0 && <span className="t-split-space"> </span>}
          {by === "words" ? (
            <span className="t-split-mask">
              <span className="t-split-char">{word}</span>
            </span>
          ) : (
            <span className="t-split-word">
              {splitText(word, "chars").map((ch, ci) => (
                <span key={ci} className="t-split-mask">
                  <span className="t-split-char">{ch}</span>
                </span>
              ))}
            </span>
          )}
        </Fragment>
      ))}
    </span>
  ));

  return createElement(
    as,
    { ref: root, className: className ? `t-split ${className}` : "t-split", "data-effect": effect },
    <span className="sr-only">{lines.map((w) => w.join(" ")).join(" ")}</span>,
    <span className="t-split-vis" aria-hidden="true">{pieces}</span>,
  );
}
