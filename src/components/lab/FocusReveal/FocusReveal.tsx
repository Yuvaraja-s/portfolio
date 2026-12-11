import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { profile } from "../../../data/resume";
import { loops } from "../shared/loops";
import { useLabReducedMotion } from "../shared/motion";
import { useActive } from "../shared/useActive";
import { frameAt, type Box } from "./focusReveal";
import s from "./FocusReveal.module.css";

gsap.registerPlugin(ScrollTrigger);

const PAD = 6;

/**
 * Words sit out of focus until a camera-style focus frame travels to each one,
 * stretching across to the next word on the way, and brings it sharp.
 */
export default function FocusReveal({ text = profile.tagline, mode = "scroll" }: { text?: string; mode?: "scroll" | "timer" }) {
  const root = useRef<HTMLDivElement>(null);
  const para = useRef<HTMLParagraphElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const spans = useRef<(HTMLSpanElement | null)[]>([]);
  const boxes = useRef<Box[]>([]);
  const focus = useRef({ f: 0 });
  const reduced = useLabReducedMotion();
  const active = useActive(root);
  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  // Draw the frame and the blur for a focus position f (word index + travel).
  const paint = (f: number) => {
    const n = boxes.current.length;
    if (!n || reducedRef.current) return;
    const clamped = Math.min(n - 1, Math.max(0, f));
    const i = Math.floor(clamped), t = clamped - i;
    const b = frameAt(t, boxes.current[i], boxes.current[Math.min(n - 1, i + 1)]);
    const el = frame.current;
    if (el) {
      el.style.transform = `translate(${b.x - PAD}px, ${b.y - PAD}px)`;
      el.style.width = `${b.w + PAD * 2}px`;
      el.style.height = `${b.h + PAD * 2}px`;
    }
    const sharpTo = t > 0.6 ? i + 1 : i;
    spans.current.forEach((sp, k) => sp?.classList.toggle(s.blurred, k > sharpTo));
  };

  // Word boxes, in the paragraph's own coordinates.
  useLayoutEffect(() => {
    const p = para.current;
    if (!p) return;
    const measure = () => {
      const r = p.getBoundingClientRect();
      boxes.current = spans.current.filter(Boolean).map((sp) => {
        const b = sp!.getBoundingClientRect();
        return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };
      });
      paint(focus.current.f);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(p);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);

  // Scroll mode: the page's scroll position chooses the word.
  useEffect(() => {
    if (reduced || mode !== "scroll" || !root.current) return;
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: "top 70%",
      end: "bottom 45%",
      scrub: 0.4,
      onUpdate: (self) => {
        focus.current.f = self.progress * (words.length - 1);
        paint(focus.current.f);
      },
    });
    // Paint now: onUpdate only fires when progress changes, and the frame may have just remounted.
    focus.current.f = st.progress * (words.length - 1);
    paint(focus.current.f);
    return () => st.kill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, mode, words]);

  // The frame remounts when reduced motion turns off: draw it where the focus is.
  useLayoutEffect(() => {
    if (!reduced) paint(focus.current.f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  // Timer mode: one word every 0.9 s while on screen, then round again.
  useEffect(() => {
    if (reduced || mode !== "timer" || !active) return;
    loops.start();
    const state = focus.current;
    const tl = gsap.timeline({ repeat: -1, onRepeat: () => paint((state.f = 0)) });
    for (let k = 0; k < words.length - 1; k++) {
      tl.to(state, { f: k + 1, duration: 0.55, ease: "none", onUpdate: () => paint(state.f) }, k * 0.9 + 0.35);
    }
    tl.to({}, { duration: 1.2 });
    return () => {
      tl.kill();
      loops.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, mode, active, words]);

  return (
    <div ref={root} data-no-web className={s.root}>
      <p ref={para} className={s.text}>
        {words.map((w, i) => (
          <span key={i}>
            <span ref={(el) => (spans.current[i] = el)} className={`${s.word} ${!reduced && i > 0 ? s.blurred : ""}`}>
              {w}
            </span>{" "}
          </span>
        ))}
        {!reduced && (
          <span ref={frame} className={s.frame} aria-hidden>
            <span className={`${s.corner} ${s.tl}`} />
            <span className={`${s.corner} ${s.tr}`} />
            <span className={`${s.corner} ${s.bl}`} />
            <span className={`${s.corner} ${s.br}`} />
            <span className={s.lamp} />
          </span>
        )}
      </p>
    </div>
  );
}
