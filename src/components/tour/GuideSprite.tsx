import { useEffect, useRef } from "react";
import type { Gesture } from "../../lib/tour";
import type { AvatarMode } from "./AvatarStage";
import { guide } from "../../lib/guide";

const BASE = import.meta.env.BASE_URL;
const POSES = ["wave", "talk", "point", "think", "celebrate", "fly"] as const;
type Pose = (typeof POSES)[number];

/** Warm the browser cache so the first pose change never flashes. */
export function preloadGuideSprites() {
  for (const p of POSES) {
    const img = new Image();
    img.src = `${BASE}guide/${p}.webp`;
  }
}

type Props = { mode: AvatarMode; gesture: Gesture; speaking: boolean };

/**
 * The tour guide on phones: the same avatar, pre-rendered in each pose
 * (public/guide/*.webp), cross-faded and gently animated with CSS. No WebGL.
 */
export default function GuideSprite({ mode, gesture, speaking }: Props) {
  const pose: Pose = mode === "travel" ? "fly" : mode === "done" ? "celebrate" : gesture;
  const flip = useRef<HTMLDivElement>(null);

  // Face the same way the 3D guide would (TourRig writes guide.facing).
  // The pictures were rendered facing left (facing = -1).
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (guide.facing !== last && flip.current) {
        last = guide.facing;
        flip.current.style.transform = `scaleX(${guide.facing === -1 ? 1 : -1})`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={flip} className="guide-sprite-flip">
      <div className={`guide-sprite ${mode === "travel" ? "flying" : ""} ${speaking ? "speaking" : ""}`}>
        {POSES.map((p) => (
          <img
            key={p}
            src={`${BASE}guide/${p}.webp`}
            alt=""
            draggable={false}
            className={p === pose ? "on" : ""}
          />
        ))}
      </div>
    </div>
  );
}
