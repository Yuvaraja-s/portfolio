import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent } from "framer-motion";
import { useTrackProgress } from "../../hooks/useTrackProgress";
import { projects } from "../../data/resume";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const project = projects.find((p) => p.key === "multibrand") ?? projects[0];

/** Each act lights up the parts of the system it is about. */
const ACTS = [
  { label: "Act I", title: "One engine, three brands", lights: ["siteA", "siteB", "siteC", "admin", "api", "worker", "db"] },
  { label: "Act II", title: "Money on-chain", lights: ["siteA", "siteB", "siteC", "api", "worker", "chain"] },
  { label: "Act III", title: "Locked down", lights: ["admin", "api", "db"] },
  { label: "Act IV", title: "Proven before launch", lights: ["tests", "api", "chain"] },
].map((a, i) => ({ ...a, text: project.points[i] ?? "" }));

/** Facts from the project, as swipeable stat cards. */
const STATS = [
  { stat: "3 → 1", label: "Branded staking sites served by one backend, plus a shared admin panel" },
  { stat: "2FA", label: "TOTP is mandatory for every admin, with recovery codes and an audit log" },
  { stat: "NFT", label: "Stake NFTs minted from a Solidity contract; USDT deposits across chains" },
  { stat: "E2E", label: "Playwright suites run against local test chains, with Jest/Supertest on the API" },
];

type Node = { id: string; x: number; y: number; w: number; label: string };
const NODES: Node[] = [
  { id: "siteA", x: 20, y: 30, w: 120, label: "Brand site A" },
  { id: "siteB", x: 20, y: 95, w: 120, label: "Brand site B" },
  { id: "siteC", x: 20, y: 160, w: 120, label: "Brand site C" },
  { id: "admin", x: 20, y: 225, w: 120, label: "Admin panel" },
  { id: "api", x: 200, y: 110, w: 120, label: "Express 5 API" },
  { id: "worker", x: 380, y: 40, w: 120, label: "Jobs + signer" },
  { id: "db", x: 380, y: 130, w: 120, label: "MongoDB" },
  { id: "chain", x: 380, y: 220, w: 120, label: "Chains · NFT" },
  { id: "tests", x: 200, y: 225, w: 120, label: "Playwright · CI" },
];
const EDGES: [string, string][] = [
  ["siteA", "api"],
  ["siteB", "api"],
  ["siteC", "api"],
  ["admin", "api"],
  ["api", "worker"],
  ["api", "db"],
  ["worker", "chain"],
  ["tests", "api"],
  ["tests", "chain"],
];
const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
const H = 34;

function Diagram({ lit }: { lit: string[] }) {
  const on = (id: string) => lit.includes(id);
  return (
    <svg viewBox="0 0 520 280" className="h-auto w-full" role="img" aria-label="System diagram of the staking platform">
      {EDGES.map(([a, b]) => {
        const A = byId[a];
        const B = byId[b];
        const x1 = A.x + A.w;
        const y1 = A.y + H / 2;
        const x2 = B.x;
        const y2 = B.y + H / 2;
        const back = x2 <= x1; // tests sit under the API: draw that link vertically
        const d = back
          ? `M${A.x + A.w / 2} ${A.y} L${B.x + B.w / 2} ${B.y + H}`
          : `M${x1} ${y1} C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
        const hot = on(a) && on(b);
        return (
          <path
            key={a + b}
            d={d}
            fill="none"
            stroke={hot ? "#e0213f" : "#2a2e37"}
            strokeWidth={hot ? 2 : 1.2}
            strokeDasharray={hot ? "6 6" : undefined}
            className={hot ? "case-flow" : undefined}
            style={{ transition: "stroke 0.5s" }}
          />
        );
      })}
      {NODES.map((n) => (
        <g key={n.id} style={{ transition: "opacity 0.5s", opacity: on(n.id) ? 1 : 0.35 }}>
          <rect
            x={n.x}
            y={n.y}
            width={n.w}
            height={H}
            rx={8}
            fill={on(n.id) ? "#1d2027" : "#12141a"}
            stroke={on(n.id) ? "#e0213f" : "#2a2e37"}
            strokeWidth={on(n.id) ? 2 : 1}
            style={{ transition: "all 0.5s" }}
          />
          <text x={n.x + n.w / 2} y={n.y + H / 2 + 4} textAnchor="middle" fontSize="12" fill={on(n.id) ? "#f2f4f7" : "#a3acb9"} fontFamily="Comic Neue, sans-serif" fontWeight="700">
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * A pinned, scroll-driven case study told in four acts: the panel stays put
 * while you scroll, captions change act by act and the system diagram lights
 * the parts each act is about.
 */
export default function CaseStudy() {
  const track = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const scrollYProgress = useTrackProgress(track);
  const [act, setAct] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setAct(Math.min(ACTS.length - 1, Math.floor(v * ACTS.length * 0.999))));
  const a = ACTS[act];

  return (
    <div className="mt-28">
      <div ref={track} className="relative" style={{ height: reduced ? "auto" : `${ACTS.length * 90}vh` }}>
        {/* Invisible scroll marks, one per act, for the guided tour to fly to. */}
        {!reduced &&
          ACTS.map((x, i) => (
            <div
              key={x.label}
              aria-hidden
              data-tour={`case-act-${i}`}
              className="pointer-events-none absolute inset-x-0 h-[100vh]"
              style={{ top: `calc(${((i + 0.5) / ACTS.length).toFixed(4)} * ${ACTS.length * 90 - 100}vh + 13vh)` }}
            />
          ))}
        <div className={`${reduced ? "" : "sticky top-0 flex h-[100svh] items-center"}`}>
          <div data-tour="case-panel" className="relative w-full overflow-hidden rounded-3xl border border-ink-700 bg-ink-950/80">
            {/* cinematic letterbox and vignette */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-black/70" />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-10 border-t border-web-gold/30 bg-black/80" />
            <div aria-hidden className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_80%_80%_at_50%_50%,transparent_40%,rgba(4,5,7,0.85)_100%)]" />

            <div className="relative grid gap-8 px-5 pb-16 pt-16 sm:px-10 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-12">
              <div className="min-h-[15rem] sm:min-h-[17rem]">
                <p className="eyebrow-tag">Case file · {project.period}</p>
                <h3 className="mt-3 font-display text-[clamp(1.6rem,4.5vw,2.8rem)] leading-none tracking-[0.02em] text-paper">
                  {project.title}
                </h3>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={act}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -18 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-6"
                  >
                    <p className="font-mono text-[11px] uppercase tracking-[0.6em] text-web-gold">{a.label}</p>
                    <p className="mt-2 font-display text-[clamp(2rem,6vw,3.6rem)] leading-[0.92] tracking-[0.02em] text-paper">
                      {a.title.split(" ").map((w, i, all) => (
                        <span key={i} className={i === all.length - 1 ? "text-web-gold [text-shadow:0_0_40px_rgba(224,33,63,0.45)]" : ""}>
                          {w}{" "}
                        </span>
                      ))}
                    </p>
                    <p className="mt-4 max-w-md text-sm leading-relaxed text-mist sm:text-base">{a.text}</p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div>
                <Diagram lit={a.lights} />
                <div className="mt-5 flex items-center gap-3" aria-hidden>
                  {ACTS.map((x, i) => (
                    <span key={x.label} className={`font-mono text-[10px] uppercase tracking-[0.3em] ${i === act ? "text-paper" : "text-ink-600"}`}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  ))}
                  <span className="relative h-[2px] flex-1 overflow-hidden bg-ink-700">
                    <motion.span className="absolute inset-0 origin-left bg-web-gold" style={{ scaleX: scrollYProgress }} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* stat cards: swipe sideways, snap per card */}
      <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:px-8">
        {STATS.map((s, i) => (
          <motion.div
            key={s.stat}
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, delay: 0.07 * i }}
            className="group relative w-[min(78vw,300px)] shrink-0 snap-start overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 p-7"
          >
            <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-web-gold to-transparent" />
            <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 [background:radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(224,33,63,0.14),transparent_70%)] group-hover:opacity-100" />
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-ink-600">{String(i + 1).padStart(2, "0")}</p>
            <p className="mt-6 font-display text-5xl leading-none tracking-[0.02em] text-web-gold">{s.stat}</p>
            <p className="mt-4 text-sm leading-relaxed text-mist">{s.label}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
