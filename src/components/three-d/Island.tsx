import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { SlotBoundary } from "../lab/shared/LabSlot";
import { useInView } from "../lab/shared/useActive";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { saveDataOn } from "../../worlds/studio/mode";
import { claimSlot, hasWebGL, islandCan, islandLive } from "./island";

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

function Mounted({ onMount }: { onMount: (b: boolean) => void }) {
  useEffect(() => {
    onMount(true);
    return () => onMount(false);
  }, [onMount]);
  return null;
}

type Props<P> = {
  still: ReactNode;
  load: () => Promise<{ default: ComponentType<P> }>;
  props: P;
  margin?: string;
  className?: string;
  /** False for a piece drawn without WebGL (CSS 3D): only still mode, reduced motion and Save-Data hold it back. */
  gl?: boolean;
};

/**
 * A 3D piece that is only alive near the screen. It shows `still` (the same
 * content as plain markup) in still mode, under reduced motion, without
 * WebGL or with Save-Data, while it loads, and for good if it fails.
 */
export default function Island<P extends object>({ still, load, props, margin = "100% 0px", className, gl = true }: Props<P>) {
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, margin);
  const reduced = usePrefersReducedMotion();
  const studio = useStudioMode();
  const [capable, setCapable] = useState(false);
  useEffect(() => setCapable((!gl || hasWebGL()) && !saveDataOn()), [gl]);
  const live = islandLive({ studio, reduced, gl: capable, saveData: false });
  // WebGL pieces share one live slot, so two canvases never run at once.
  const id = useId();
  const [slot, setSlot] = useState(!gl);
  useEffect(() => {
    if (!gl) return setSlot(true);
    if (!(live && near) || !box.current) return setSlot(false);
    return claimSlot(id, box.current, setSlot);
  }, [gl, live, near, id]);
  const on = live && near && slot;
  // "live" on the box only once the piece itself is in, so a section can hide its plain copy.
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!on) setReady(false);
  }, [on]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const Piece = useMemo(() => lazy(load) as unknown as ComponentType<P & JSX.IntrinsicAttributes>, []);
  return (
    <div ref={box} className={className} data-island={ready ? "live" : "still"} data-can={islandCan({ live, failed }) ? "1" : "0"}>
      {on ? (
        <SlotBoundary fallback={still} onFail={() => {
            setReady(false);
            setFailed(true);
          }}>
          <Suspense fallback={still}>
            <Piece {...props} />
            <Mounted onMount={setReady} />
          </Suspense>
        </SlotBoundary>
      ) : (
        still
      )}
    </div>
  );
}
