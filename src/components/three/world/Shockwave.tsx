import { useEffect } from "react";
import { world } from "../../../lib/world";
import { audio } from "../../../lib/audio";

/** Page elements that keep their own clicks; the shockwave only fires on empty space. */
const INTERACTIVE = "a, button, input, select, textarea, label, [role=button], [role=dialog], [data-tour], .glass, .glow-card, .tilt-host";

/** Click empty space: a ring ripples out through the stars (see Starfield). */
export default function Shockwave() {
  useEffect(() => {
    const html = document.documentElement;
    const onDown = (e: PointerEvent) => {
      if (
        e.pointerType !== "mouse" ||
        e.button !== 0 ||
        html.classList.contains("touring") ||
        html.classList.contains("booting") ||
        (e.target as HTMLElement | null)?.closest?.(INTERACTIVE)
      )
        return;
      world.shock = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
        at: performance.now(),
      };
      audio.whoosh();
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}
