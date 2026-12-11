import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { principles } from "../../../data/resume";
import { loops } from "../shared/loops";
import { useLabReducedMotion } from "../shared/motion";
import { useActive } from "../shared/useActive";
import { pathThrough, stepReveal, type Pt } from "./stepPath";
import s from "./StepPath.module.css";

gsap.registerPlugin(ScrollTrigger);

type Step = { title: string; text: string };

const DEFAULT_STEPS: Step[] = principles.map((p) => ({ title: p.title, text: p.back }));

/**
 * Process steps joined by one dashed line that hops from dot to dot. The line
 * draws itself in as you scroll, each step fades up as the line reaches it,
 * then a ruby stretch keeps travelling along the finished line.
 */
export default function StepPath({ steps = DEFAULT_STEPS }: { steps?: Step[] }) {
  const root = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const mask = useRef<SVGPathElement>(null);
  const travel = useRef<SVGPathElement>(null);
  const [points, setPoints] = useState<Pt[]>([]);
  const geom = useRef({ total: 0, stops: [] as number[], progress: 0 });
  const reduced = useLabReducedMotion();
  const active = useActive(root);
  const maskId = useRef(`step-mask-${Math.random().toString(36).slice(2)}`).current;

  // Dot centres, measured in the root's own coordinates.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setPoints(
        dots.current.filter(Boolean).map((d) => {
          const b = d!.getBoundingClientRect();
          return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 };
        })
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [steps.length]);

  const d = pathThrough(points);

  // Apply a draw progress (0–1) to the line and the steps.
  const paint = (p: number) => {
    const g = geom.current;
    g.progress = p;
    if (mask.current) mask.current.style.strokeDashoffset = String(g.total * (1 - p));
    const vis = stepReveal(p, g.stops);
    items.current.forEach((li, i) => {
      if (!li) return;
      li.style.opacity = String(vis[i] ?? 1);
      li.style.transform = `translateY(${(1 - (vis[i] ?? 1)) * 12}px)`;
    });
    if (travel.current) travel.current.style.opacity = p > 0.98 ? "1" : "0";
  };

  // Path length and each dot's position along it; then scroll drives the draw.
  useEffect(() => {
    const el = root.current, m = mask.current;
    if (!el || !m || points.length === 0) return;
    const probe = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const total = m.getTotalLength();
    const stops = points.map((_, k) => {
      if (k === 0) return 0;
      probe.setAttribute("d", pathThrough(points.slice(0, k + 1)));
      return total ? probe.getTotalLength() / total : 1;
    });
    geom.current.total = total;
    geom.current.stops = stops;
    m.style.strokeDasharray = String(total);

    if (reduced) {
      paint(1);
      return;
    }
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 75%",
      end: "bottom 65%",
      scrub: true,
      onUpdate: (self) => paint(self.progress),
    });
    paint(st.progress);
    return () => st.kill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, reduced]);

  // The ruby stretch travels along the finished line while on screen.
  useEffect(() => {
    const t = travel.current;
    const total = geom.current.total;
    if (!t || reduced || !active || !total) return;
    const seg = Math.min(90, total * 0.12);
    t.style.strokeDasharray = `${seg} ${total}`;
    loops.start();
    const tween = gsap.fromTo(t, { strokeDashoffset: seg }, { strokeDashoffset: -total, duration: Math.max(2.4, total / 260), ease: "none", repeat: -1 });
    return () => {
      tween.kill();
      loops.stop();
    };
  }, [active, reduced, d]);

  return (
    <div ref={root} data-no-web className={s.root}>
      <svg className={s.svg} aria-hidden>
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse">
            <path ref={mask} d={d} fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
          </mask>
        </defs>
        <path d={d} className={s.line} mask={`url(#${maskId})`} />
        <path ref={travel} d={d} className={s.travel} style={{ opacity: 0 }} />
      </svg>
      <ol className={s.steps}>
        {steps.map((step, i) => (
          <li key={step.title} ref={(el) => (items.current[i] = el)} className={s.step} style={{ opacity: reduced ? 1 : 0 }}>
            <span ref={(el) => (dots.current[i] = el)} className={s.dot} aria-hidden />
            <div className={s.card}>
              <p className={s.num}>{String(i + 1).padStart(2, "0")}</p>
              <h3 className={s.title}>{step.title}</h3>
              <p className={s.text}>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
