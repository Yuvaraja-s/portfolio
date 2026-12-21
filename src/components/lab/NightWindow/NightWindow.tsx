import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useLabReducedMotion } from "../shared/motion";
import { useActive } from "../shared/useActive";
import { building, ROUTE, timeOfDay, type Route, type Segment, type Station } from "./journey";
import s from "./NightWindow.module.css";

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
const css = (c: RGB, a = 1) => `rgba(${c.map(Math.round).join(",")},${a})`;
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const NIGHT = { top: [5, 6, 10] as RGB, low: [16, 20, 30] as RGB };
// The palette's blue (#093E78) at the horizon: dusk deep, dawn a lighter wash of it. No red.
const DUSK = { top: [10, 22, 44] as RGB, low: [9, 62, 120] as RGB };
const DAWN = { top: [16, 38, 72] as RGB, low: [52, 104, 160] as RGB };
const INK: RGB = [7, 8, 11];

/** What the window looks out on between the stations: open country, or a city's towers. */
export type Scenery = "country" | "city";

/** How far inside any segment of this kind p is: 0 outside, 1 inside, eased over `ramp` at each end. */
function inside(p: number, kind: Segment["kind"], ramp: number, segments: Segment[]): number {
  let v = 0;
  for (const sg of segments) {
    if (sg.kind !== kind) continue;
    v = Math.max(v, smoothstep(sg.from - ramp, sg.from + ramp, p) * (1 - smoothstep(sg.to - ramp, sg.to + ramp, p)));
  }
  return v;
}

const clockOf = (hour: number) => {
  const m = Math.round(hour * 60) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const nearest = (p: number, stations: Station[]) => stations.reduce((a, b) => (Math.abs(b.at - p) < Math.abs(a.at - p) ? b : a));

/** Fixed star field (x, y in 0–1, size, phase). */
const STARS = Array.from({ length: 150 }, (_, i) => {
  const r = (k: number) => {
    const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
    return v - Math.floor(v);
  };
  return { x: r(1), y: r(2) * 0.6, size: 0.5 + r(3) * 1.1, phase: r(4) * 6.28 };
});

/** One ridge of hills at world x. */
const ridge = (x: number, layer: number) =>
  0.5 + 0.28 * Math.sin(x * (0.004 + layer * 0.002) + layer * 1.7) + 0.16 * Math.sin(x * (0.011 + layer * 0.003) + layer * 4.1) + 0.06 * Math.sin(x * 0.031 + layer);

/** Three layers of towers, nearer ones darker and faster; at night their windows light up, a few in lime. */
function city(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, horizon: number, low: RGB, stars: number, river: number) {
  const SPEEDS = [2, 6, 18];
  for (let layer = 0; layer < 3; layer++) {
    const alpha = layer === 2 ? 1 - river : 1;
    if (alpha <= 0.01) continue;
    const slot = W * [0.06, 0.085, 0.13][layer];
    const off = p * W * SPEEDS[layer];
    const base = horizon + layer * H * 0.09;
    const band = H * [0.3, 0.38, 0.5][layer];
    const body = mix(low, INK, [0.62, 0.82, 0.94][layer]);
    const win = Math.max(1, slot / 9);
    for (let i = Math.floor(off / slot) - 1; i * slot - off < W; i++) {
      const b = building(i, layer);
      const x = i * slot - off, w = slot * b.fill, top = base - band * b.h;
      ctx.fillStyle = css(body, alpha);
      ctx.fillRect(x, top, w, H - top);
      if (layer === 0 || stars < 0.02) continue;
      // Windows on a grid; how many are lit follows the night and the tower.
      for (let wy = top + win * 1.5; wy < H - win; wy += win * 2.2)
        for (let wx = x + win; wx < x + w - win; wx += win * 2) {
          const k = Math.sin(wx * 12.9898 + wy * 78.233 + i) * 43758.5453;
          const r = k - Math.floor(k);
          if (r > b.lit * stars * 0.7) continue;
          ctx.fillStyle = r < 0.015 ? `rgba(212,253,97,${0.9 * alpha})` : `rgba(246,228,198,${(0.6 + 0.4 * r) * alpha})`;
          ctx.fillRect(wx, wy, win, win * 1.2);
        }
    }
  }
}

/** Paint the window for progress p. */
function paint(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, route: Route, scenery: Scenery) {
  const { stars, sun } = timeOfDay(p);
  const day = p < 0.5 ? DUSK : DAWN;
  const top = mix(NIGHT.top, day.top, sun);
  const low = mix(NIGHT.low, day.low, sun);
  const horizon = H * 0.62;

  // Sky.
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, css(top));
  g.addColorStop(1, css(low));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Stars, twinkling with the journey (no clock: the scene only changes when p does).
  if (stars > 0.01) {
    for (const st of STARS) {
      const a = stars * (0.45 + 0.55 * Math.abs(Math.sin(st.phase + p * 60)));
      ctx.fillStyle = `rgba(232,236,242,${a})`;
      ctx.fillRect(st.x * W, st.y * H, st.size * (W / 600), st.size * (W / 600));
    }
    // The moon arcs across the night.
    const q = (p - 0.1) / 0.8;
    const mx = W * (0.15 + 0.7 * q), my = H * (0.3 - 0.18 * Math.sin(Math.PI * Math.min(1, Math.max(0, q))));
    const mg = ctx.createRadialGradient(mx, my, 0, mx, my, W * 0.08);
    mg.addColorStop(0, `rgba(238,242,247,${0.9 * stars})`);
    mg.addColorStop(0.12, `rgba(238,242,247,${0.85 * stars})`);
    mg.addColorStop(0.16, `rgba(238,242,247,${0.12 * stars})`);
    mg.addColorStop(1, "rgba(238,242,247,0)");
    ctx.fillStyle = mg;
    ctx.fillRect(mx - W * 0.08, my - W * 0.08, W * 0.16, W * 0.16);
  }

  // Sun: setting on the right at dusk, rising on the left at dawn (behind the hills).
  if (sun > 0.01) {
    const dusk = p < 0.5;
    const k = dusk ? p / 0.18 : (1 - p) / 0.18;
    const sx = dusk ? W * 0.76 : W * 0.24;
    const sy = horizon - H * 0.12 + k * H * 0.22;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.22);
    sg.addColorStop(0, `rgba(244,241,238,${sun})`);
    sg.addColorStop(0.07, `rgba(220,230,242,${sun})`);
    sg.addColorStop(0.1, `rgba(9,62,120,${0.35 * sun})`);
    sg.addColorStop(1, "rgba(9,62,120,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(sx - W * 0.22, sy - W * 0.22, W * 0.44, W * 0.44);
  }

  const river = inside(p, "river", 0.008, route.segments);

  // Three hill layers, nearer ones darker and faster (parallax); or the city's towers.
  const SPEEDS = [2, 6, 18];
  if (scenery === "city") city(ctx, W, H, p, horizon, low, stars, river);
  else for (let layer = 0; layer < 3; layer++) {
    const alpha = layer === 2 ? 1 - river : 1;
    if (alpha <= 0.01) continue;
    const off = p * W * SPEEDS[layer];
    const base = horizon + layer * H * 0.09;
    const amp = H * [0.1, 0.13, 0.17][layer];
    ctx.fillStyle = css(mix(low, INK, [0.6, 0.8, 0.93][layer]), alpha);
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += Math.max(2, W / 160)) ctx.lineTo(x, base - amp * ridge((x + off) / (W / 600), layer));
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  }

  // Telegraph poles flick past in the foreground.
  if (river < 0.99) {
    const gap = W * 0.42, off = (p * W * 40) % gap;
    ctx.strokeStyle = css(INK, 1 - river);
    ctx.lineWidth = Math.max(2, W / 260);
    for (let x = -off; x < W + gap; x += gap) {
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x, H * 0.5);
      ctx.moveTo(x - W * 0.03, H * 0.53);
      ctx.lineTo(x + W * 0.03, H * 0.53);
      ctx.stroke();
    }
  }

  // A river: water to the horizon with sky reflections, shimmer and the bridge's girders.
  if (river > 0.01) {
    const wy = horizon + H * 0.05;
    const wg = ctx.createLinearGradient(0, wy, 0, H);
    wg.addColorStop(0, css(mix(low, [242, 244, 247], 0.12), river));
    wg.addColorStop(1, css(mix(top, INK, 0.4), river));
    ctx.fillStyle = wg;
    ctx.fillRect(0, wy, W, H - wy);
    ctx.fillStyle = `rgba(232,236,242,${0.35 * river})`;
    for (let i = 0; i < 26; i++) {
      const x = (i * 137.5 + p * W * 14) % (W * 1.1) - W * 0.05;
      const y = wy + ((i * 53) % 100) / 100 * (H - wy);
      ctx.fillRect(x, y, W * (0.03 + (i % 4) * 0.012), Math.max(1, H / 300));
    }
    // Girders sweeping past.
    const gap = W * 0.18, off = (p * W * 70) % gap;
    ctx.strokeStyle = css(INK, river);
    ctx.lineWidth = Math.max(3, W / 160);
    for (let x = -off - gap; x < W + gap; x += gap) {
      ctx.beginPath();
      ctx.moveTo(x, H * 0.08);
      ctx.lineTo(x + gap, H * 0.92);
      ctx.moveTo(x + gap, H * 0.08);
      ctx.lineTo(x, H * 0.92);
      ctx.stroke();
    }
    ctx.fillStyle = css(INK, river);
    ctx.fillRect(0, 0, W, H * 0.08);
    ctx.fillRect(0, H * 0.92, W, H * 0.08);
  }

  // A tunnel: black, with lamps flickering past.
  const tunnel = inside(p, "tunnel", 0.006, route.segments);
  if (tunnel > 0.01) {
    ctx.fillStyle = `rgba(2,2,3,${0.97 * tunnel})`;
    ctx.fillRect(0, 0, W, H);
    // Lamps sit between whole steps of the route; each flashes briefly as it passes.
    const spacing = 0.004;
    const lamp = (Math.floor(p / spacing) + 0.5) * spacing;
    const d = (p - lamp) / spacing;
    const flick = Math.exp(-((d / 0.18) ** 2)) * tunnel;
    ctx.fillStyle = `rgba(217,222,230,${0.1 * flick})`;
    ctx.fillRect(0, 0, W, H);
    const lx = W * (0.5 - d * 1.6);
    const lg = ctx.createLinearGradient(lx - W * 0.1, 0, lx + W * 0.1, 0);
    lg.addColorStop(0, "rgba(242,230,210,0)");
    lg.addColorStop(0.5, `rgba(242,230,210,${0.55 * flick})`);
    lg.addColorStop(1, "rgba(242,230,210,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(lx - W * 0.1, 0, W * 0.2, H);
  }

  // Glass: a faint diagonal glare.
  const gl = ctx.createLinearGradient(0, 0, W, H);
  gl.addColorStop(0.25, "rgba(255,255,255,0)");
  gl.addColorStop(0.32, "rgba(255,255,255,0.045)");
  gl.addColorStop(0.4, "rgba(255,255,255,0)");
  ctx.fillStyle = gl;
  ctx.fillRect(0, 0, W, H);
}

/**
 * A sleeper ticket for an overnight run. Drag the train along the route (or
 * use the arrow keys) and the window time-lapses through dusk, tunnels and a
 * river to dawn. Give it a route of your own, and city scenery for towers
 * in place of the hills.
 */
export default function NightWindow({ route = ROUTE, scenery = "country" }: { route?: Route; scenery?: Scenery }) {
  const reduced = useLabReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const active = useActive(root);
  const [p, setP] = useState(0);
  const pRef = useRef(0);
  const tween = useRef<gsap.core.Tween | null>(null);
  const goal = useRef(0); // where the train is headed: the last drag or key target
  const raf = useRef(0);
  const dirty = useRef(true);
  const activeRef = useRef(active);
  activeRef.current = active;
  const look = useRef({ route, scenery });
  look.current = { route, scenery };

  const draw = () => {
    raf.current = 0;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    if (!activeRef.current) {
      dirty.current = true;
      return;
    }
    dirty.current = false;
    paint(ctx, c.width, c.height, pRef.current, look.current.route, look.current.scenery);
  };
  const schedule = () => {
    if (!raf.current) raf.current = requestAnimationFrame(draw);
  };

  // Redraw only on change: p moved, the size changed, or it came back on screen.
  useEffect(() => {
    pRef.current = p;
    schedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p]);
  useEffect(() => {
    schedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, scenery]);
  useEffect(() => {
    if (active && dirty.current) schedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      schedule();
    });
    ro.observe(c);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      tween.current?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setFromX = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    tween.current?.kill();
    goal.current = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    setP(goal.current);
  };
  const drag = useRef<number | null>(null);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = e.pointerId;
    setFromX(e.clientX);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current === e.pointerId) setFromX(e.clientX);
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current === e.pointerId) drag.current = null;
  };

  // Keys move the train; with motion on, a short tween carries the view between the two points.
  const goTo = (target: number) => {
    const to = Math.min(1, Math.max(0, target));
    goal.current = to;
    tween.current?.kill();
    if (reduced) {
      setP(to);
      return;
    }
    const st = { v: pRef.current };
    tween.current = gsap.to(st, { v: to, duration: 0.45, ease: "power2.out", onUpdate: () => setP(st.v) });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const cur = goal.current;
    const step = e.shiftKey ? 0.1 : 0.02;
    const map: Record<string, number> = {
      ArrowRight: cur + step, ArrowUp: cur + step, ArrowLeft: cur - step, ArrowDown: cur - step,
      PageUp: cur + 0.1, PageDown: cur - 0.1, Home: 0, End: 1,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    goTo(map[e.key]);
  };

  const t = timeOfDay(p);
  const near = nearest(p, route.stations);
  const clock = clockOf(t.hour);

  return (
    <div ref={root} data-no-web className={s.root}>
      <div className={s.ticket}>
        <div className={s.head}>
          <span className={s.route}>
            {route.stations[0].name} <span aria-hidden>→</span> {route.stations[route.stations.length - 1].name}
          </span>
          <span className={s.clock} aria-hidden>
            {clock}
          </span>
        </div>
        <div className={s.window}>
          <canvas ref={canvas} className={s.canvas} aria-hidden />
        </div>
        <div ref={track} className={s.track} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span className={s.line} aria-hidden />
          {route.stations.map((st, i) => (
            <span key={st.name} className={`${s.stop} ${st === near ? s.near : ""} ${i % 2 ? s.below : ""} ${i === 0 ? s.first : ""} ${i === route.stations.length - 1 ? s.last : ""}`} style={{ left: `${st.at * 100}%` }} aria-hidden>
              <span className={s.tick} />
              <span className={s.name}>{st.name}</span>
            </span>
          ))}
          <div
            className={s.train}
            style={{ left: `${p * 100}%` }}
            role="slider"
            tabIndex={0}
            aria-label="Train position"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(p * 100)}
            aria-valuetext={`${near.name}, ${clock}`}
            onKeyDown={onKey}
          >
            <svg viewBox="0 0 40 18" width="40" height="18" aria-hidden>
              <rect x="1" y="1" width="38" height="16" rx="5" />
              <rect x="6" y="5" width="6" height="5" rx="1" className={s.pane} />
              <rect x="15" y="5" width="6" height="5" rx="1" className={s.pane} />
              <rect x="24" y="5" width="6" height="5" rx="1" className={s.pane} />
              <circle cx="35" cy="12" r="1.6" className={s.lamp} />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
