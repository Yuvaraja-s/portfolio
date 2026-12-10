import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValueEvent } from "framer-motion";
import { projects, type Project } from "../../data/resume";
import { useTrackProgress } from "../../hooks/useTrackProgress";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
/** Scroll room is sized for the project with the most points, so switching never jumps the page. */
const MAX_ACTS = Math.max(...projects.map((p) => p.points.length));

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** "React 19" → "React", "Tailwind v4" → "Tailwind": how a tool tends to be written in the notes. */
const baseName = (tool: string) => tool.replace(/\s+v?\d+(\.\d+)*$/i, "");
const toolPattern = (tool: string) => new RegExp(`(^|[^A-Za-z])(${escape(baseName(tool))})(?![A-Za-z])`, "i");

/** Tools from the project's stack that a point mentions. */
function toolsIn(point: string, stack: string[]) {
  return stack.filter((t) => toolPattern(t).test(point));
}

/** The point with every mentioned tool picked out in ruby. */
function Highlighted({ text, stack }: { text: string; stack: string[] }) {
  const names = Array.from(new Set(stack.map(baseName))).sort((a, b) => b.length - a.length);
  if (!names.length) return <>{text}</>;
  const re = new RegExp(`(${names.map(escape).join("|")})(?![A-Za-z])`, "gi");
  const parts = text.split(re);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          <span key={i} className="text-web-gold">
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </>
  );
}

const W = 560;
const H = 300;
const NODE_H = 30;

/** The project's stack round a hub; tools the current act mentions light up. */
function StackMap({ project, lit }: { project: Project; lit: string[] }) {
  const n = project.stack.length;
  const nodes = project.stack.map((tool, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const w = Math.max(78, tool.length * 7.4 + 22);
    return { tool, w, x: W / 2 + Math.cos(a) * 205, y: H / 2 + Math.sin(a) * 112 };
  });
  const hub = project.kind === "professional" ? "Production" : "Open source";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${project.title}: ${project.stack.join(", ")}`}>
      {nodes.map((nd) => {
        const on = lit.includes(nd.tool);
        return (
          <line
            key={"l" + nd.tool}
            x1={W / 2}
            y1={H / 2}
            x2={nd.x}
            y2={nd.y}
            stroke={on ? "#e0213f" : "#2a2e37"}
            strokeWidth={on ? 2 : 1.2}
            strokeDasharray={on ? "6 6" : undefined}
            className={on ? "case-flow" : undefined}
            style={{ transition: "stroke 0.5s" }}
          />
        );
      })}
      <g>
        <rect x={W / 2 - 60} y={H / 2 - 18} width={120} height={36} rx={18} fill="#e0213f" />
        <text x={W / 2} y={H / 2 + 5} textAnchor="middle" fontSize="13" fill="#f2f4f7" fontFamily="JetBrains Mono Variable, monospace" fontWeight="500">
          {hub}
        </text>
      </g>
      {nodes.map((nd) => {
        const on = lit.includes(nd.tool);
        return (
          <g key={nd.tool} style={{ transition: "opacity 0.5s", opacity: on ? 1 : 0.75 }}>
            <rect
              x={nd.x - nd.w / 2}
              y={nd.y - NODE_H / 2}
              width={nd.w}
              height={NODE_H}
              rx={8}
              fill={on ? "#1d2027" : "#12141a"}
              stroke={on ? "#e0213f" : "#2a2e37"}
              strokeWidth={on ? 2 : 1}
              style={{ transition: "all 0.5s" }}
            />
            <text x={nd.x} y={nd.y + 4} textAnchor="middle" fontSize="12" fill={on ? "#f2f4f7" : "#a3acb9"} fontFamily="JetBrains Mono Variable, monospace" fontWeight="500">
              {nd.tool}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Every project as a case file told in acts. Pick a project; the panel stays
 * pinned while you scroll, each act is one of its build notes, and the tools
 * that note mentions light up on the project's stack map.
 */
export default function CaseStudy() {
  const track = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [key, setKey] = useState(projects[0].key);
  const project = projects.find((p) => p.key === key) ?? projects[0];
  const acts = project.points;
  const progress = useTrackProgress(track);
  const [act, setAct] = useState(0);
  const actAt = (v: number) => Math.min(acts.length - 1, Math.floor(v * acts.length * 0.999));
  useMotionValueEvent(progress, "change", (v) => setAct(actAt(v)));
  // A new project has its own number of acts: re-read where the scroll is.
  useEffect(() => setAct(actAt(progress.get())), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = Math.min(act, acts.length - 1);
  const lit = useMemo(() => toolsIn(acts[current] ?? "", project.stack), [acts, current, project.stack]);

  return (
    <div className="mt-28">
      <div ref={track} className="relative" style={{ height: reduced ? "auto" : `${MAX_ACTS * 80 + 20}vh` }}>
        {/* Invisible scroll marks for the guided tour to fly to (act 1 and act 3 of the first project). */}
        {!reduced &&
          [0, 2].map((i) => (
            <div
              key={i}
              aria-hidden
              data-tour={`case-act-${i}`}
              className="pointer-events-none absolute inset-x-0 h-[100vh]"
              style={{ top: `calc(${((i + 0.5) / projects[0].points.length).toFixed(4)} * ${MAX_ACTS * 80 - 80}vh + 13vh)` }}
            />
          ))}
        <div className={reduced ? "" : "sticky top-0 flex h-[100svh] items-center"}>
          <div data-tour="case-panel" className="relative w-full overflow-hidden rounded-3xl border border-ink-700 bg-ink-950/80">
            <div aria-hidden className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_80%_80%_at_50%_50%,transparent_40%,rgba(4,5,7,0.85)_100%)]" />

            {/* project picker */}
            <div className="relative z-10 flex gap-2 overflow-x-auto border-b border-ink-700 bg-black/60 px-4 py-3 [scrollbar-width:none] sm:px-8">
              {projects.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={p.key === key}
                  onClick={() => setKey(p.key)}
                  className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.15em] transition-colors ${
                    p.key === key ? "border-web-gold bg-web-gold text-paper" : "border-ink-600 text-mist hover:border-web-platinum hover:text-paper"
                  }`}
                >
                  {p.title.length > 26 ? p.title.slice(0, 24).trimEnd() + "…" : p.title}
                </button>
              ))}
            </div>

            <div className="relative grid gap-6 px-5 pb-12 pt-8 sm:px-10 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-12">
              <div className="min-h-[15rem] sm:min-h-[17rem]">
                <p className="eyebrow-tag">Case file · {project.period}</p>
                <h3 className="mt-3 font-display text-[clamp(1.6rem,4.5vw,2.8rem)] leading-none tracking-[0.02em] text-paper">
                  {project.title}
                </h3>
                  <motion.div
                    key={project.key + current}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-6"
                  >
                    <p className="font-mono text-[11px] uppercase tracking-[0.6em] text-web-gold">Act {ROMAN[current]}</p>
                    <p className="mt-3 max-w-xl text-lg font-semibold leading-snug text-paper sm:text-xl">
                      <Highlighted text={acts[current]} stack={project.stack} />
                    </p>
                  </motion.div>
              </div>

              <div>
                <div className="hidden sm:block">
                  <StackMap project={project} lit={lit} />
                </div>
                {/* phones: the stack as chips, the act's tools lit */}
                <div className="flex flex-wrap gap-2 sm:hidden" aria-label={`Stack: ${project.stack.join(", ")}`}>
                  {project.stack.map((t) => (
                    <span
                      key={t}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors duration-500 ${
                        lit.includes(t) ? "border-web-gold bg-web-gold/15 text-paper" : "border-ink-600 text-mist"
                      }`}
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-3" aria-hidden>
                  {acts.map((_, i) => (
                    <span key={i} className={`font-mono text-[10px] uppercase tracking-[0.3em] ${i === current ? "text-paper" : "text-ink-600"}`}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  ))}
                  <span className="relative h-[2px] flex-1 overflow-hidden bg-ink-700">
                    <motion.span className="absolute inset-0 origin-left bg-web-gold" style={{ scaleX: progress }} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
