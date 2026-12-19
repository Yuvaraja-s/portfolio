import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { SlotBoundary } from "../lab/shared/LabSlot";
import { useInView } from "../lab/shared/useActive";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { saveDataOn } from "../../worlds/studio/mode";
import { hasWebGL, islandLive } from "./island";

function useStudioMode(): string | undefined {
  const [mode, setMode] = useState<string | undefined>(() => (typeof document === "undefined" ? undefined : document.documentElement.dataset.studio));
  useEffect(() => {
    const html = document.documentElement;
    const mo = new MutationObserver(() => setMode(html.dataset.studio));
    mo.observe(html, { attributes: true, attributeFilter: ["data-studio"] });
    setMode(html.dataset.studio);
    return () => mo.disconnect();
  }, []);
  return mode;
}

type Props<P> = {
  still: ReactNode;
  load: () => Promise<{ default: ComponentType<P> }>;
  props: P;
  margin?: string;
  className?: string;
};

/**
 * A 3D piece that is only alive near the screen. It shows `still` (the same
 * content as plain markup) in still mode, under reduced motion, without
 * WebGL or with Save-Data, while it loads, and for good if it fails.
 */
export default function Island<P extends object>({ still, load, props, margin = "100% 0px", className }: Props<P>) {
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, margin);
  const reduced = usePrefersReducedMotion();
  const studio = useStudioMode();
  const [capable, setCapable] = useState(false);
  useEffect(() => setCapable(hasWebGL() && !saveDataOn()), []);
  const live = islandLive({ studio, reduced, gl: capable, saveData: false });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const Piece = useMemo(() => lazy(load) as unknown as ComponentType<P & JSX.IntrinsicAttributes>, []);
  return (
    <div ref={box} className={className} data-island={live && near ? "live" : "still"}>
      {live && near ? (
        <SlotBoundary fallback={still}>
          <Suspense fallback={still}>
            <Piece {...props} />
          </Suspense>
        </SlotBoundary>
      ) : (
        still
      )}
    </div>
  );
}
