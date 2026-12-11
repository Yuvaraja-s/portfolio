import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { loops } from "../shared/loops";
import { useLabReducedMotion } from "../shared/motion";
import { useActive } from "../shared/useActive";
import { splitForAnimation, styleFor, THANKS, type MerciStyle } from "./merci";
import s from "./Merci.module.css";

const HOLD = 1.4;
const EXIT = 0.4;

const ENTER: Record<Exclude<MerciStyle, "type" | "scramble">, gsap.TweenVars> = {
  blur: { filter: "blur(14px)", opacity: 0, scale: 1.2, duration: 0.7, ease: "power3.out" },
  rise: { yPercent: 90, opacity: 0, duration: 0.6, ease: "power4.out" },
  flip: { rotateX: -100, opacity: 0, transformOrigin: "50% 50% -0.3em", duration: 0.7, ease: "back.out(1.6)" },
  wave: { y: -48, opacity: 0, duration: 0.8, ease: "elastic.out(1, 0.45)" },
};

/** "Thank you" in ten languages, each arriving letter by letter in its own style, a ruby dot riding the front. */
export default function Merci({ phrases = THANKS }: { phrases?: { lang: string; text: string }[] }) {
  const root = useRef<HTMLDivElement>(null);
  const phrase = useRef<HTMLParagraphElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const units = useRef<(HTMLSpanElement | null)[]>([]);
  const [index, setIndex] = useState(0);
  const reduced = useLabReducedMotion();
  const active = useActive(root);
  const current = phrases[index % phrases.length];
  const pieces = useMemo(() => splitForAnimation(current.text, current.lang), [current]);
  const rtl = current.lang === "ar";
  const style = styleFor(index);

  // Park the dot at the end of the phrase (used when nothing animates).
  const parkDot = () => {
    const p = phrase.current, d = dot.current;
    if (!p || !d) return;
    gsap.set(d, { x: rtl ? -d.offsetWidth * 1.6 : p.offsetWidth + d.offsetWidth * 0.6, opacity: 1 });
  };

  useLayoutEffect(() => {
    const els = units.current.slice(0, pieces.length).filter(Boolean) as HTMLSpanElement[];
    const p = phrase.current, d = dot.current;
    if (!p || !d || !els.length) return;
    if (!active) {
      gsap.set(els, { clearProps: "all" });
      parkDot();
      return;
    }
    loops.start();
    const next = () => setIndex((i) => (i + 1) % phrases.length);
    const tl = gsap.timeline({ onComplete: next });

    // The dot rides the front: to the far edge of each piece as it starts.
    const ride = (el: HTMLElement) => {
      const x = rtl ? el.offsetLeft - d.offsetWidth * 1.6 : el.offsetLeft + el.offsetWidth + d.offsetWidth * 0.6;
      gsap.to(d, { x, duration: 0.25, ease: "power2.out", overwrite: true });
    };
    gsap.set(d, { x: rtl ? p.offsetWidth : 0, opacity: 1 });

    if (reduced) {
      tl.from(p, { opacity: 0, duration: 0.5 });
      parkDot();
    } else if (els.length === 1) {
      // Joined scripts: one wipe in reading direction, the dot travelling with it.
      tl.fromTo(
        els[0],
        { clipPath: rtl ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" },
        {
          clipPath: "inset(0 0% 0 0%)",
          duration: 0.9,
          ease: "power2.inOut",
          onUpdate() {
            const k = this.progress();
            gsap.set(d, { x: rtl ? p.offsetWidth * (1 - k) - d.offsetWidth * 1.6 : p.offsetWidth * k + d.offsetWidth * 0.6 });
          },
        }
      );
    } else if (style === "type") {
      els.forEach((el, k) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.01, onStart: () => ride(el) }, k * 0.09));
    } else if (style === "scramble") {
      const pool = pieces.filter((x) => x.trim());
      els.forEach((el, k) => {
        const final = pieces[k];
        const state = { t: 0 };
        tl.fromTo(
          state,
          { t: 0 },
          {
            t: 1,
            duration: 0.45,
            ease: "none",
            onStart: () => {
              el.style.opacity = "1";
              ride(el);
            },
            onUpdate: () => {
              el.textContent = state.t < 1 && final.trim() ? pool[Math.floor(Math.random() * pool.length)] : final;
            },
            onComplete: () => {
              el.textContent = final;
            },
          },
          k * 0.07
        );
        gsap.set(el, { opacity: 0 });
      });
    } else {
      els.forEach((el, k) => tl.from(el, { ...ENTER[style], onStart: () => ride(el) }, k * 0.06));
    }

    tl.to({}, { duration: HOLD });
    tl.to(reduced ? p : els, { opacity: 0, y: reduced ? 0 : -10, stagger: reduced ? 0 : 0.02, duration: EXIT, ease: "power2.in" });
    tl.to(d, { opacity: 0, duration: 0.2 }, "<");

    return () => {
      tl.kill();
      gsap.killTweensOf(d);
      gsap.set([p, ...els], { clearProps: "all" });
      els.forEach((el, k) => (el.textContent = pieces[k]));
      loops.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, active, reduced, pieces]);

  useEffect(() => () => gsap.killTweensOf(dot.current), []);

  return (
    <div ref={root} data-no-web className={s.root}>
      <p ref={phrase} key={index} lang={current.lang} dir={rtl ? "rtl" : "ltr"} className={s.phrase}>
        {/* The phrase as plain text for screen readers; the animated letters below are hidden from them. */}
        <span className={s.sr}>{current.text}</span>
        {pieces.map((piece, k) => (
          <span key={k} ref={(el) => (units.current[k] = el)} className={s.unit} aria-hidden>
            {piece}
          </span>
        ))}
        <span ref={dot} className={s.dot} aria-hidden />
      </p>
      <div className={s.meta} aria-hidden>
        <span>{current.lang}</span>
        <span>{String((index % phrases.length) + 1).padStart(2, "0")} / {String(phrases.length).padStart(2, "0")}</span>
        <span>{reduced ? "fade" : pieces.length === 1 ? "wipe" : style}</span>
      </div>
    </div>
  );
}
