import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { useActive } from "../lab/shared/useActive";

/** Keeps a demand-driven canvas drawing while `running`; one frame at a time otherwise. */
function Pump({ running }: { running: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!running) return;
    let id = 0;
    const tick = () => {
      invalidate();
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, invalidate]);
  return null;
}

/**
 * The small canvas a 3D island draws in. It fills its positioned parent,
 * caps the pixel ratio (2 on desktop, 1.5 on phones) and only draws while it
 * is on screen in a visible tab. `camera` is passed through to R3F.
 */
export default function IslandCanvas({
  children,
  camera,
  className,
  label,
  onKeyDown,
  touchAction = "pan-y",
  orthographic,
  onPointerDown,
  boxRef,
}: {
  children: ReactNode;
  camera?: Record<string, unknown>;
  className?: string;
  label?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  touchAction?: string;
  orthographic?: boolean;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  boxRef?: React.RefObject<HTMLDivElement>;
}) {
  const own = useRef<HTMLDivElement>(null);
  const box = boxRef ?? own;
  const active = useActive(box);
  const phone = typeof window !== "undefined" && window.innerWidth < 768;
  return (
    <div
      ref={box}
      className={className}
      style={{ position: "absolute", inset: 0, touchAction }}
      tabIndex={label ? 0 : undefined}
      role={label ? "group" : undefined}
      aria-label={label}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
    >
      <Canvas
        dpr={phone ? [1, 1.5] : [1, 2]}
        frameloop="demand"
        flat
        orthographic={orthographic}
        camera={camera as never}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ touchAction }}
      >
        <Pump running={active} />
        <Suspense fallback={null}>{children}</Suspense>
      </Canvas>
    </div>
  );
}
