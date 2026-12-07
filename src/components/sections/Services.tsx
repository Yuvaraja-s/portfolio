import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Bot, Box, Gauge, Layers, LucideIcon, ShieldCheck, Wallet } from "lucide-react";
import { services } from "../../data/resume";
import SectionHeading from "../ui/SectionHeading";
import { CREAM, inkOn, ORANGE, RED, YELLOW } from "../../lib/palette";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const icons: Record<string, LucideIcon> = {
  fullstack: Layers,
  web3: Wallet,
  security: ShieldCheck,
  perf: Gauge,
  ai: Bot,
  "3d": Box,
};

const FACE_COLOURS = [RED, YELLOW, ORANGE, CREAM, YELLOW, RED];

/**
 * Six faces of a cube, one per service: front, right, back, left, top,
 * bottom. `rest` is the cube rotation that brings that face to the front.
 */
const FACES = [
  { place: "rotateY(0deg)", rest: { x: 0, y: 0 }, n: [0, 0, 1] },
  { place: "rotateY(90deg)", rest: { x: 0, y: -90 }, n: [1, 0, 0] },
  { place: "rotateY(180deg)", rest: { x: 0, y: -180 }, n: [0, 0, -1] },
  { place: "rotateY(-90deg)", rest: { x: 0, y: 90 }, n: [-1, 0, 0] },
  { place: "rotateX(90deg)", rest: { x: -90, y: 0 }, n: [0, -1, 0] },
  { place: "rotateX(-90deg)", rest: { x: 90, y: 0 }, n: [0, 1, 0] },
];

const rad = (d: number) => (d * Math.PI) / 180;

/** Which face points at the viewer for a cube turned rotateX(rx) rotateY(ry). */
function frontFace(rx: number, ry: number) {
  let best = 0;
  let bestZ = -Infinity;
  FACES.forEach((f, i) => {
    const [x, y, z] = f.n;
    // rotateY, then rotateX (CSS applies the right-most transform first)
    const z1 = -x * Math.sin(rad(ry)) + z * Math.cos(rad(ry));
    const z2 = y * Math.sin(rad(rx)) + z1 * Math.cos(rad(rx));
    if (z2 > bestZ) {
      bestZ = z2;
      best = i;
    }
  });
  return best;
}

/** The equivalent of `target` (mod 360) nearest to `from`, so the cube never spins the long way. */
const nearest = (from: number, target: number) => target + Math.round((from - target) / 360) * 360;

function Cube({ active, onActive }: { active: number; onActive: (i: number) => void }) {
  const reduced = usePrefersReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const sx = useSpring(rx, { stiffness: 120, damping: 18 });
  const sy = useSpring(ry, { stiffness: 120, damping: 18 });
  // A resting three-quarter tilt that follows the pointer, so the cube always reads as a solid.
  const tiltX = useSpring(-14, { stiffness: 90, damping: 16 });
  const tiltY = useSpring(22, { stiffness: 90, damping: 16 });
  const transform = useTransform([sx, sy, tiltX, tiltY], ([a, b, tx, ty]: number[]) =>
    `rotateX(${a + tx}deg) rotateY(${b + ty}deg)`
  );
  const drag = useRef<{ x: number; y: number; rx: number; ry: number; samples: { x: number; y: number; t: number }[] } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  // Picking a side from the list turns the cube to it (the short way round).
  useEffect(() => {
    if (frontFace(rx.get(), ry.get()) === active) return;
    rx.set(FACES[active].rest.x);
    ry.set(nearest(ry.get(), FACES[active].rest.y));
  }, [active, rx, ry]);

  const settle = (vx = 0, vy = 0) => {
    // Throw: carry the release speed on, then snap to the nearest face.
    const x = Math.max(-90, Math.min(90, Math.round((rx.get() - vy * 180) / 90) * 90));
    const y = Math.round((ry.get() + vx * 180) / 90) * 90;
    rx.set(x);
    ry.set(x === 0 ? y : Math.round(ry.get() / 360) * 360);
    onActive(frontFace(x, x === 0 ? y : Math.round(ry.get() / 360) * 360));
  };

  return (
    <div
      ref={stage}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY, rx: rx.get(), ry: ry.get(), samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) {
          if (e.pointerType !== "mouse" || reduced || !stage.current) return;
          const r = stage.current.getBoundingClientRect();
          tiltY.set(22 + ((e.clientX - r.left) / r.width - 0.5) * 18);
          tiltX.set(-14 - ((e.clientY - r.top) / r.height - 0.5) * 14);
          return;
        }
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        ry.set(d.ry + dx * 0.45);
        rx.set(Math.max(-100, Math.min(100, d.rx - dy * 0.45)));
        d.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
        if (d.samples.length > 6) d.samples.shift();
        onActive(frontFace(rx.get(), ry.get()));
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        const first = d.samples.find((s) => e.timeStamp - s.t < 120) ?? d.samples[0];
        const dt = Math.max(16, e.timeStamp - first.t);
        const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5;
        if (!moved) return;
        settle(((e.clientX - first.x) / dt) * 0.45, ((e.clientY - first.y) / dt) * 0.45);
      }}
      onPointerCancel={() => {
        drag.current = null;
        settle();
      }}
      onPointerLeave={() => {
        tiltX.set(-14);
        tiltY.set(22);
      }}
      data-cursor="Spin"
      className="relative flex h-[380px] cursor-grab touch-none select-none items-center justify-center [perspective:1100px] active:cursor-grabbing sm:h-[460px]"
    >
      {/* floor shadow */}
      <div aria-hidden className="absolute bottom-[8%] h-10 w-[60%] rounded-[50%] bg-black/70 blur-xl" />
      <motion.div
        style={{ transform }}
        className="relative h-[230px] w-[230px] [transform-style:preserve-3d] sm:h-[290px] sm:w-[290px]"
      >
        {services.map((s, i) => {
          const Icon = icons[s.key] ?? Layers;
          const bg = FACE_COLOURS[i];
          const fg = inkOn(bg);
          return (
            <div
              key={s.key}
              className="absolute inset-0 flex flex-col justify-between border-[5px] border-ink-950 p-5 [backface-visibility:hidden] sm:p-6"
              style={{
                transform: `${FACES[i].place} translateZ(var(--half))`,
                background: bg,
                color: fg,
                // half the cube's edge, so each face sits on the surface
                ["--half" as string]: "calc(var(--cube) / 2)",
              }}
            >
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-950" style={{ color: bg === CREAM ? RED : bg }}>
                  <Icon size={22} />
                </span>
                <span className="font-hero text-4xl font-black leading-none opacity-90">0{i + 1}</span>
              </div>
              <div>
                <h3 className="font-display text-2xl leading-none tracking-[0.02em] sm:text-3xl">{s.title}</h3>
                <p className="mt-2 text-[11px] leading-snug opacity-85 sm:text-xs">{s.copy}</p>
              </div>
            </div>
          );
        })}
      </motion.div>
      <p className="pointer-events-none absolute left-0 top-0 font-mono text-[10px] uppercase tracking-[0.3em] text-mist">
        <span className="text-web-champagne">✦</span> Drag to spin the cube · {String(active + 1).padStart(2, "0")} / 06
      </p>
    </div>
  );
}

/** Six services on the faces of a cube you spin by hand, with the index beside it. */
export default function Services() {
  const [active, setActive] = useState(0);
  const s = services[active];

  return (
    <section id="services" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8">
      <SectionHeading
        index="02"
        kicker="Services"
        title="What I"
        accent="build."
        description="Six things I'm hired for, one on each face. Grab the cube and spin it, or pick a side from the list."
      />

      <div className="grid items-center gap-10 [--cube:230px] sm:[--cube:290px] lg:grid-cols-[1fr_1fr]">
        <Cube active={active} onActive={setActive} />

        <div>
          <ol className="divide-y-2 divide-ink-800 border-y-2 border-ink-800">
            {services.map((sv, i) => {
              const on = i === active;
              const c = FACE_COLOURS[i] === CREAM ? RED : FACE_COLOURS[i];
              return (
                <li key={sv.key}>
                  <button
                    type="button"
                    data-tour={`service-${i}`}
                    aria-pressed={on}
                    onClick={() => setActive(i)}
                    onMouseEnter={() => setActive(i)}
                    className="group flex w-full items-center gap-4 py-3.5 text-left"
                  >
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-bold transition-colors"
                      style={{ borderColor: c, background: on ? c : "transparent", color: on ? inkOn(c) : c }}
                    >
                      0{i + 1}
                    </span>
                    <span className={`font-display text-2xl tracking-[0.02em] transition-colors sm:text-3xl ${on ? "text-paper" : "text-mist group-hover:text-paper"}`}>
                      {sv.title}
                    </span>
                    <motion.span
                      aria-hidden
                      animate={{ scaleX: on ? 1 : 0 }}
                      className="ml-auto h-[3px] w-16 origin-right"
                      style={{ background: c }}
                    />
                  </button>
                </li>
              );
            })}
          </ol>
          <motion.div key={s.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap gap-2">
            {s.tags.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
