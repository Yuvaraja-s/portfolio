import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getLenis } from "../../hooks/useLenis";
import type { LabRoute } from "../../lib/labRoute";
import { openLab } from "../../lib/labRoute";
import LabTile from "./LabTile";
import { LAB } from "./registry";
import { LabMotionContext } from "./shared/motion";
import { loops } from "./shared/loops";
import "./shared/labTokens.css";

declare global {
  interface Window {
    __labLoops?: number;
  }
}

/** One component alone: for direct links, device frames and checks. */
function Single({ id, frame }: { id: string; frame: boolean }) {
  const entry = LAB.find((e) => e.id === id);
  const Component = useMemo(() => (entry ? lazy(entry.load) : null), [entry]);
  return (
    <div className={frame ? "" : "min-h-screen"}>
      {!frame && (
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-ink-700 bg-ink-950/90 px-5 py-2 backdrop-blur">
          <button
            type="button"
            onClick={() => openLab(null)}
            className="min-h-[44px] font-mono text-[11px] uppercase tracking-[0.2em] text-mist transition-colors hover:text-paper"
          >
            ← All components
          </button>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mist">{entry?.name ?? "Motion Lab"}</span>
        </div>
      )}
      {entry && Component ? (
        <>
          {entry.scroll && <div aria-hidden style={{ height: "80vh" }} />}
          <div data-lab-single={entry.id} style={{ minHeight: entry.height }}>
            <Suspense fallback={null}>
              <Component />
            </Suspense>
          </div>
          {(entry.scroll || !frame) && <div aria-hidden style={{ height: frame ? "80vh" : "120vh" }} />}
        </>
      ) : (
        <p className="px-5 py-24 text-center text-mist">No component called “{id}”.</p>
      )}
    </div>
  );
}

/** The hidden Motion Lab: every interaction component, each previewable on its own. */
export default function LabPage({ route }: { route: LabRoute }) {
  const [switched, setSwitched] = useState(false);
  const reduced = route.reduced || switched;

  // Lets checks read how many animation loops are running.
  useEffect(() => {
    Object.defineProperty(window, "__labLoops", { get: () => loops.count(), configurable: true });
    return () => {
      delete window.__labLoops;
    };
  }, []);

  // Opening one component starts at its top; "All components" returns to where the list was left.
  const listY = useRef(0);
  const shownId = useRef(route.id);
  useEffect(() => {
    if (route.id) return;
    // Kept while the list shows: by the time the route changes the page has already shortened.
    const keep = () => void (listY.current = window.scrollY);
    window.addEventListener("scroll", keep, { passive: true });
    return () => window.removeEventListener("scroll", keep);
  }, [route.id]);
  useLayoutEffect(() => {
    const from = shownId.current;
    shownId.current = route.id;
    if (from === route.id) return;
    const y = route.id ? 0 : listY.current;
    const lenis = getLenis();
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(y, { immediate: true, force: true });
    }
    window.scrollTo(0, y);
  }, [route.id]);

  useEffect(() => {
    document.title = route.id ? `${LAB.find((e) => e.id === route.id)?.name ?? route.id} · Motion Lab` : "Motion Lab";
  }, [route.id]);

  return (
    <LabMotionContext.Provider value={reduced}>
      <div data-lab-root className="min-h-screen bg-ink-950 text-paper">
        {route.id ? (
          <Single id={route.id} frame={route.frame} />
        ) : (
          <main className="mx-auto max-w-6xl px-5 pb-32 pt-16 sm:px-8">
            <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-mist">{LAB.length} components</p>
                <h1 className="mt-2 font-display text-5xl text-paper sm:text-6xl">Motion Lab</h1>
                <p className="mt-3 max-w-xl text-sm text-mist">
                  Interaction experiments, each in its own frame. Try them at desktop, tablet and phone width.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reduced}
                disabled={route.reduced}
                onClick={() => setSwitched((v) => !v)}
                className="flex min-h-[44px] items-center gap-3 rounded-full border border-ink-600 px-4 font-mono text-[11px] uppercase tracking-wider text-mist transition-colors hover:border-web-platinum hover:text-paper"
              >
                <span className={`relative h-5 w-9 rounded-full transition-colors ${reduced ? "bg-web-platinum" : "bg-ink-700"}`}>
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-ink-950 transition-transform ${reduced ? "translate-x-[18px]" : "translate-x-0.5"}`}
                  />
                </span>
                Reduced motion
              </button>
            </header>
            {LAB.map((entry) => (
              <LabTile key={entry.id} entry={entry} reduced={reduced} />
            ))}
          </main>
        )}
      </div>
    </LabMotionContext.Provider>
  );
}
