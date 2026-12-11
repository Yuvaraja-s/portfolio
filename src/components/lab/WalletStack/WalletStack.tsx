import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { labProjects, type LabProject } from "../demo";
import { useLabReducedMotion } from "../shared/motion";
import { walletLayout } from "./wallet";
import s from "./WalletStack.module.css";

gsap.registerPlugin(Flip);

const STRIP = 56;
const SHEET = 240;
const DEFAULT_PASSES = labProjects.filter((p) => p.kind === "professional").slice(0, 4);

/** A pass: a project, and where the data has them its contributions and links. */
export type Pass = LabProject & { points?: string[]; live?: string; repo?: string };

type Props = {
  passes?: Pass[];
  /** The raised pass, when the page decides it (e.g. a "view" button elsewhere); otherwise the stack keeps its own. */
  active?: number | null;
  onActiveChange?: (i: number | null) => void;
  /** A pass's full height in px, for longer detail sheets. */
  sheet?: number;
};

/**
 * Project passes stacked like a wallet: each shows its header strip. Raise one
 * and the others slide down and tuck under it while its detail sheet comes out.
 */
export default function WalletStack({ passes = DEFAULT_PASSES, active: shown, onActiveChange, sheet = SHEET }: Props) {
  const [own, setOwn] = useState<number | null>(null);
  const active = shown !== undefined ? shown : own;
  const setActive = (i: number | null) => {
    if (shown === undefined) setOwn(i);
    onActiveChange?.(i);
  };
  const reduced = useLabReducedMotion();
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const heads = useRef<(HTMLButtonElement | null)[]>([]);
  const first = useRef(true);
  const base = useId();

  // Place the passes: instantly the first time (and when reduced), otherwise a Flip from where they were.
  useLayoutEffect(() => {
    const nodes = els.current.filter(Boolean) as HTMLDivElement[];
    const layout = walletLayout(nodes.length, active, { strip: STRIP, sheet });
    const place = () => nodes.forEach((el, i) => gsap.set(el, { y: layout[i].y, scale: layout[i].scale, zIndex: layout[i].z, transformOrigin: "50% 0%" }));
    const sheets = nodes.map((el) => el.querySelectorAll("[data-sheet-in]"));
    if (first.current || reduced) {
      first.current = false;
      place();
      return;
    }
    const state = Flip.getState(nodes, { props: "zIndex" });
    place();
    const tl = gsap.timeline();
    tl.add(Flip.from(state, { duration: 0.62, ease: "power3.inOut", scale: true }), 0);
    if (active !== null) {
      tl.fromTo(sheets[active], { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: "power2.out", stagger: 0.06, clearProps: "transform,opacity" }, 0.28);
    }
    return () => {
      tl.progress(1).kill();
    };
  }, [active, reduced, sheet]);

  // Esc returns to the stack, with focus on the pass that was raised.
  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      heads.current[active]?.focus({ preventScroll: true });
      setActive(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active]);

  return (
    <div className={s.root}>
      <div
        className={s.wallet}
        style={{ height: Math.max((passes.length - 1) * STRIP + sheet, sheet + 8 * Math.max(0, passes.length - 2) + sheet + 8) }}
      >
        {passes.map((p, i) => {
          const raised = active === i;
          const rich = !!p.points?.length;
          const sheetId = `${base}-sheet-${i}`;
          return (
            <div
              key={p.key}
              ref={(el) => (els.current[i] = el)}
              className={`${s.pass} ${raised ? s.raised : ""} ${reduced ? s.reduced : ""}`}
              style={{ ["--accent" as string]: p.accent, ["--sheet" as string]: `${sheet}px` }}
              onClick={(e) => {
                // Tapping anywhere on the raised pass (outside its header button) returns to the stack.
                if (raised && !(e.target as HTMLElement).closest("button")) setActive(null);
              }}
            >
              <h3 className={s.headWrap}>
                <button
                  ref={(el) => (heads.current[i] = el)}
                  type="button"
                  className={s.head}
                  aria-expanded={raised}
                  aria-controls={sheetId}
                  onClick={() => setActive(raised ? null : i)}
                >
                  <span className={s.title}>{p.title}</span>
                  <span className={s.period}>{p.period}</span>
                </button>
              </h3>
              <div className={s.face} aria-hidden>
                <span className={s.number}>{String(i + 1).padStart(2, "0")}</span>
                <span className={s.kind}>{p.kind === "professional" ? "Professional" : "Open source"}</span>
              </div>
              <div id={sheetId} className={s.sheet} aria-hidden={!raised} data-lenis-prevent>
                {rich && (
                  <p data-sheet-in className={s.meta}>
                    {p.period} · {p.kind === "professional" ? "Production" : "Open source"}
                  </p>
                )}
                <p data-sheet-in className={s.desc}>
                  {p.description}
                </p>
                <ul data-sheet-in className={s.chips} aria-label="Stack">
                  {(rich ? p.stack : p.stack.slice(0, 8)).map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                {rich && (
                  <ul data-sheet-in className={s.points} aria-label="What I built">
                    {p.points!.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                )}
                {(p.live || p.repo) && (
                  <p data-sheet-in className={s.links}>
                    {p.live && (
                      <a href={p.live} target="_blank" rel="noreferrer" tabIndex={raised ? 0 : -1}>
                        Live <span aria-hidden>↗</span>
                      </a>
                    )}
                    {p.repo && (
                      <a href={p.repo} target="_blank" rel="noreferrer" tabIndex={raised ? 0 : -1}>
                        Code <span aria-hidden>↗</span>
                      </a>
                    )}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
