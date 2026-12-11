import { Component, Suspense, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { glPool } from "./glPool";
import { loops } from "./loops";
import { useActive, useInView } from "./useActive";

/** If the canvas cannot start (no WebGL, a failed texture), fall back to the poster. */
class GLBoundary extends Component<{ fallback: ReactNode; onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** R3F drops a canvas's context 500 ms after it unmounts; its slot is held a little longer. */
const CONTEXT_GRACE = 700;

/**
 * A WebGL stage for the lab. The canvas mounts only near the viewport and only
 * while it holds one of the pool's two slots; otherwise `poster` shows. It
 * draws every frame only while on screen in a visible tab (counted in loops),
 * and releases its slot and disposes its context when it leaves.
 * `overlay` (DOM over the canvas, e.g. buttons) shows only while it is live.
 * It fills its nearest positioned ancestor. `id` names the component; each
 * instance holds its own slot.
 */
export function GLStage({
  id,
  poster,
  children,
  dpr = [1, 2],
  overlay,
}: {
  id: string;
  poster: ReactNode;
  children: ReactNode;
  dpr?: [number, number];
  overlay?: ReactNode;
}) {
  const slotId = `${id}:${useId()}`;
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, "120px");
  const active = useActive(box);
  const [slot, setSlot] = useState(false);
  const [failed, setFailed] = useState(false);
  const live = near && slot && !failed;

  // Hold a slot while near; if the pool is full, wait for one to free up.
  useEffect(() => {
    if (!near || failed) return;
    const tryTake = () => {
      if (glPool.acquire(slotId)) setSlot(true);
    };
    tryTake();
    const off = glPool.subscribe(() => {
      if (!glPool.live().includes(slotId)) tryTake();
    });
    return () => {
      off();
      glPool.releaseAfter(slotId, CONTEXT_GRACE);
      setSlot(false);
    };
  }, [near, failed, slotId]);

  const drawing = live && active;
  useEffect(() => {
    if (!drawing) return;
    loops.start();
    return () => loops.stop();
  }, [drawing]);

  return (
    <div ref={box} style={{ position: "absolute", inset: 0 }} data-gl-live={live ? "" : undefined}>
      {live ? (
        <GLBoundary fallback={poster} onError={() => setFailed(true)}>
          <Canvas dpr={dpr} frameloop={drawing ? "always" : "never"} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <Suspense fallback={null}>{children}</Suspense>
          </Canvas>
          {overlay}
        </GLBoundary>
      ) : (
        poster
      )}
    </div>
  );
}
