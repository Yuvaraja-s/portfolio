import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { world } from "../../lib/world";
import { HERO_MODEL } from "../../worlds/city/hero/heroModel";
import { easeToward, senseFrom } from "./sense";

/** How near the hero (in NDC) the pointer starts to register. */
const RADIUS = 0.35;
/** A press held this long, anywhere on the scene, ramps the sense to full (touch screens have no hover). */
const HOLD_MS = 400;
/** A held press that wanders further than this (px) is a scroll or a drag, not a hold. */
const SLOP = 12;
/** Anything a press could mean to use rather than hold. */
const INTERACTIVE = "a, button, input, textarea, select, label, summary, [role='button'], [role='slider'], [role='radio'], [contenteditable]";

/** What the sense effects read: the hero's head on screen (NDC) and in the world, and whether a hold is on. */
export const sense = {
  head: new THREE.Vector3(),
  ndc: { x: 0, y: 0, on: false },
  holding: false,
};

/**
 * The hero's sixth sense: each frame, the hero's head is projected to the
 * screen and the pointer's nearness to it (senseFrom) — or a press held
 * 400 ms anywhere on the scene — becomes world.sense, eased by 0.15 a frame.
 * Mount once, inside the city's canvas.
 */
export function useSpiderSense() {
  const camera = useThree((st) => st.camera);
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), mouse: false, timer: 0, x0: 0, y0: 0 }), []);

  useEffect(() => {
    const clear = () => {
      window.clearTimeout(tmp.timer);
      tmp.timer = 0;
      sense.holding = false;
    };
    const down = (e: PointerEvent) => {
      tmp.mouse = e.pointerType === "mouse";
      if (tmp.mouse || e.button > 0) return;
      if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
      clear();
      tmp.x0 = e.clientX;
      tmp.y0 = e.clientY;
      tmp.timer = window.setTimeout(() => (sense.holding = true), HOLD_MS);
    };
    const move = (e: PointerEvent) => {
      tmp.mouse = e.pointerType === "mouse";
      if ((tmp.timer || sense.holding) && Math.hypot(e.clientX - tmp.x0, e.clientY - tmp.y0) > SLOP) clear();
    };
    const leave = () => (tmp.mouse = false);
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", clear, { passive: true });
    window.addEventListener("pointercancel", clear, { passive: true });
    window.addEventListener("scroll", clear, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      clear();
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", clear);
      window.removeEventListener("pointercancel", clear);
      window.removeEventListener("scroll", clear);
      document.documentElement.removeEventListener("pointerleave", leave);
      world.sense = 0;
    };
  }, [tmp]);

  useFrame((_, dt) => {
    const s = world.scene;
    let target = 0;
    sense.ndc.on = false;
    if (s && s.set === 0 && s.hero !== "hidden") {
      sense.head.set(s.heroPos[0], s.heroPos[1] + HERO_MODEL.height * 0.9, s.heroPos[2]);
      const v = tmp.v.copy(sense.head).project(camera);
      // In front of the camera and on (or just off) the screen.
      if (v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2) {
        sense.ndc.x = v.x;
        sense.ndc.y = v.y;
        sense.ndc.on = true;
        target = sense.holding ? 1 : tmp.mouse ? senseFrom(world.pointer, sense.ndc, RADIUS) : 0;
      }
    }
    if (!sense.ndc.on && sense.holding) target = 0;
    // Eased by real time (a slow frame rate must not slow the ramp), up to half a second a frame.
    world.sense = easeToward(world.sense, target, 0.15, Math.min(dt, 0.5));
    if (world.sense < 1e-4) world.sense = 0;
  });
}
