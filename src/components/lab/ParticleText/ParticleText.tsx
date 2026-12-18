import { useEffect, useRef } from "react";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { profile } from "../../../data/resume";
import { loops } from "../shared/loops";
import { useLabReducedMotion } from "../shared/motion";
import { useActive } from "../shared/useActive";
import { dotBudget, homeDots, makeDots, rainDots, stepDots, type Dots } from "./particles";
import s from "./ParticleText.module.css";

const FONT = '700 100px "Space Grotesk Variable", system-ui, sans-serif';

/** Dots for a word drawn to fit a w×h box: every n-th opaque pixel, to about `budget` dots. */
function sampleWord(text: string, w: number, h: number, budget: number, font = FONT, align: CanvasTextAlign = "center") {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.floor(w));
  c.height = Math.max(1, Math.floor(h));
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = font;
  const size = Math.min((100 * w * 0.86) / Math.max(1, g.measureText(text).width), h * 0.62);
  g.font = font.replace("100px", `${size}px`);
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText(text, align === "left" ? 0 : w / 2, h / 2);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  let opaque = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) opaque++;
  const step = Math.max(1, Math.round(Math.sqrt(opaque / budget)));
  const homes: { x: number; y: number }[] = [];
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      if (data[(y * c.width + x) * 4 + 3] > 128) homes.push({ x: x + (Math.random() - 0.5) * step * 0.6, y: y + (Math.random() - 0.5) * step * 0.6 });
    }
  }
  return homes;
}

type Props = {
  text?: string;
  color?: string;
  /** Canvas font at 100px, e.g. '400 100px "Bebas Neue", sans-serif'. */
  font?: string;
  /** Glow on moving dots. */
  glow?: string;
  /** Show the "Sweep through the letters" hint (default true). */
  hint?: boolean;
  /** Hidden from assistive tech, for use beside the real text (default false: role img, labelled). */
  decorative?: boolean;
  /** Leave unset for the plain word; false hides it; turning true rains the dots down into it. */
  rainIn?: boolean;
  /** Where the word sits in its box (default centre; left to line up with type beside it). */
  align?: "center" | "left";
};

/** A word made of thousands of dots: the pointer sweeps them aside and they spring home, wobbling, brighter while they move. */
export default function ParticleText({ text = profile.first, color = "#d9dee6", font = FONT, glow = "rgba(212,253,97,0.9)", hint = true, decorative = false, rainIn, align = "center" }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useLabReducedMotion();
  const active = useActive(root);
  const isMobile = useIsMobile();
  const state = useRef<{ dots: Dots | null; w: number; h: number; pointer: { x: number; y: number; r: number; active: boolean }; moved: number; wake: () => void; rained: boolean }>({
    dots: null, w: 0, h: 0, pointer: { x: 0, y: 0, r: 60, active: false }, moved: 0, wake: () => {}, rained: false,
  });
  const rainRef = useRef(rainIn);
  rainRef.current = rainIn;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  /** The rain, once, when rainIn turns true and the dots exist (the still word when reduced). */
  const maybeRain = () => {
    const st = state.current;
    if (rainRef.current !== true || st.rained || !st.dots) return;
    st.rained = true;
    if (!reducedRef.current) rainDots(st.dots, st.h);
  };

  // Build the dots for the current size (and again on resize or font load).
  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!el || !cv) return;
    const st = state.current;
    const build = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      cv.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
      st.w = r.width;
      st.h = r.height;
      st.pointer.r = Math.max(40, Math.min(r.width, r.height) * 0.14);
      st.dots = makeDots(sampleWord(text, r.width, r.height, dotBudget(isMobile), font, align));
      maybeRain(); // rebuilt after the rain (a resize, the font arriving): just the word
      draw();
      st.wake();
    };
    const ro = new ResizeObserver(build);
    ro.observe(el);
    document.fonts?.load(font).then(build).catch(() => {});
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, isMobile, font, align]);

  useEffect(() => {
    maybeRain();
    draw();
    state.current.wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rainIn]);

  const draw = () => {
    const cv = canvas.current, st = state.current, d = st.dots;
    if (!cv || !d) return;
    const g = cv.getContext("2d")!;
    g.clearRect(0, 0, st.w, st.h);
    if (rainRef.current === false) return;
    const slow = new Path2D(), fast = new Path2D();
    for (let i = 0; i < d.x.length; i++) {
      const speed = Math.abs(d.vx[i]) + Math.abs(d.vy[i]);
      if (speed > 60) fast.rect(d.x[i] - 1, d.y[i] - 1, 2.4, 2.4);
      else slow.rect(d.x[i] - 0.8, d.y[i] - 0.8, 1.6, 1.6);
    }
    g.globalAlpha = 0.8;
    g.fillStyle = color;
    g.fill(slow);
    g.globalAlpha = 1;
    g.fillStyle = "#ffffff";
    g.shadowColor = glow;
    g.shadowBlur = 6;
    g.fill(fast);
    g.shadowBlur = 0;
  };

  // The animation loop: runs while on screen, sleeps once every dot has settled.
  useEffect(() => {
    const st = state.current;
    if (reduced || !active) {
      // Reduced motion shows the still word, even if it flips on mid-sweep.
      if (reduced && st.dots) homeDots(st.dots);
      draw();
      st.wake = () => {};
      return;
    }
    let raf = 0, last = 0, running = false;
    const tick = (t: number) => {
      const dt = Math.min(1 / 30, last ? (t - last) / 1000 : 1 / 60);
      last = t;
      const d = st.dots;
      if (d) {
        stepDots(d, st.pointer, dt);
        draw();
        // Sleep once nothing moves: dots home with the pointer gone, or still around a resting pointer.
        let speed = 0, away = 0;
        for (let i = 0; i < d.x.length; i += 7) {
          speed += Math.abs(d.vx[i]) + Math.abs(d.vy[i]);
          away += Math.abs(d.x[i] - d.hx[i]) + Math.abs(d.y[i] - d.hy[i]);
        }
        const resting = st.pointer.active && t - st.moved > 400;
        if (speed < 0.5 && (resting || (!st.pointer.active && away < 0.5))) return sleep();
      }
      raf = requestAnimationFrame(tick);
    };
    const sleep = () => {
      running = false;
      last = 0;
      loops.stop();
    };
    st.wake = () => {
      if (running) return;
      running = true;
      loops.start();
      raf = requestAnimationFrame(tick);
    };
    st.wake();
    return () => {
      cancelAnimationFrame(raf);
      if (running) sleep();
      st.wake = () => {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced, color, glow]);

  const move = (e: React.PointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    const p = state.current.pointer;
    p.x = e.clientX - r.left;
    p.y = e.clientY - r.top;
    p.active = true;
    state.current.moved = performance.now();
    state.current.wake();
  };
  const leave = () => {
    state.current.pointer.active = false;
    state.current.wake();
  };

  return (
    <div
      ref={root}
      data-no-web className={s.root}
      onPointerMove={move}
      onPointerDown={move}
      onPointerLeave={leave}
      onPointerUp={(e) => e.pointerType !== "mouse" && leave()}
      onPointerCancel={leave}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": text })}
    >
      <canvas ref={canvas} className={s.canvas} />
      {hint && (
        <p className={s.hint} aria-hidden>
          {reduced ? text : "Sweep through the letters"}
        </p>
      )}
    </div>
  );
}
