import { useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import Portrait, { type PortraitState } from "./Portrait";
import { trackScroll } from "../scroll";

/** Re-draws on scroll (demand frameloop): the grains follow the page and lift away into About. */
function Scene() {
  const invalidate = useThree((s) => s.invalidate);
  const [state, setState] = useState<PortraitState>({ chapter: 0, transition: 0 });
  // Past About the grains are gone: one state for all later chapters, so scrolling there draws nothing new.
  useEffect(
    () =>
      trackScroll((s) => {
        const next = s.chapter >= 2 ? { chapter: 2, transition: 1 } : { chapter: s.chapter, transition: s.transition };
        setState((prev) => (prev.chapter === next.chapter && prev.transition === next.transition ? prev : next));
      }),
    [],
  );
  // Draw once the new state is in (drawing in the scroll callback would draw the old one).
  useEffect(() => invalidate(), [state, invalidate]);
  return <Portrait state={state} />;
}

/**
 * Phones: the grain portrait alone, in a light transparent canvas over the
 * posters (no films, no bust, no wall). Its own chunk, only for phones
 * that would otherwise be live.
 */
export default function PhonePortrait() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-screen supports-[height:100lvh]:h-[100lvh]" aria-hidden data-studio-portrait>
      <Canvas frameloop="demand" dpr={[1, 2]} gl={{ antialias: false, alpha: true, powerPreference: "default" }} camera={{ position: [0, 0, 1] }}>
        <Scene />
      </Canvas>
    </div>
  );
}
