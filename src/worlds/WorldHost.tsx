import { Component, lazy, Suspense, useEffect, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { intro } from "../lib/intro";
import { isOff } from "../lib/testSwitches";
import { useWorldChoice, type WorldKey } from "../lib/experience";
import HudSlot from "./HudSlot";
import { hasCity2 } from "./city/media";

type Lazy = LazyExoticComponent<ComponentType>;

/** Each world is its own chunk: only the chosen one is ever downloaded. */
const SCENES: Partial<Record<WorldKey, { scene: Lazy; backdrop: Lazy; hud: Lazy }>> = {
  city: {
    // The HUD and reticle are not needed for the first paint: their own small chunk.
    hud: lazy(() => import("../components/hud/Hud")),
    scene: lazy(() => import("./city/CityWorld")),
    backdrop: lazy(() => import("./city/CityBackdrop")),
  },
};

/** The photographic chapter pictures (their own chunk). */
const ChapterMedia = lazy(() => import("./city/ChapterMedia"));

/**
 * What draws. With the pictures (media) they are always there, under the scene,
 * so a lost context or a scene that throws leaves the city on screen; the old
 * still backdrop is only for the all-3D mode (?off=media), as the scene's stand-in.
 */
export function layers({ still, media }: { still: boolean; media: boolean }) {
  return { media, backdrop: !media && still, scene: !still };
}

/** Whether this browser can draw the 3D worlds at all (three.js needs WebGL 2). The probe's context is released at once. */
function hasWebGL(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** If the scene throws while starting (no context, a failed chunk), report it and draw nothing: the page itself stays. */
class WorldBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Renders the chosen world: its 3D scene, or its still backdrop when motion is off or WebGL is missing or lost. */
export default function WorldHost() {
  const choice = useWorldChoice();
  const reduced = usePrefersReducedMotion();
  const [noGL] = useState(() => !hasWebGL());
  const [lost, setLost] = useState(false);
  const still = reduced || isOff("world") || noGL || lost;

  // If the GPU drops the context (driver reset, too many tabs) or the scene fails to start, stay on the still backdrop: no retry.
  // The event does not bubble, so listen while it travels down to the canvas.
  useEffect(() => {
    // Only the city's own canvas: a lab stage releasing its context on the way out is not a loss.
    const onLost = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-city-quality]")) setLost(true);
    };
    document.addEventListener("webglcontextlost", onLost, true);
    return () => document.removeEventListener("webglcontextlost", onLost, true);
  }, []);
  const entry = SCENES[choice] ?? SCENES.city!;

  // A still backdrop has nothing to wait for.
  useEffect(() => {
    if (still) intro.markWorldReady();
  }, [still]);

  const [media] = useState(() => hasCity2() && !isOff("media"));
  const show = layers({ still, media });
  const View = still ? entry.backdrop : entry.scene;
  const Hud = entry.hud;
  return (
    <>
      {show.media && (
        <Suspense fallback={null}>
          <ChapterMedia gl={!noGL && !lost} />
        </Suspense>
      )}
      {/* Keyed so the backdrop gets a fresh boundary once the scene has failed. */}
      {(show.scene || show.backdrop) && (
        <WorldBoundary key={still ? "still" : "scene"} onError={() => setLost(true)}>
          <Suspense fallback={null}>
            <View />
          </Suspense>
        </WorldBoundary>
      )}
      <HudSlot>
        <Hud />
      </HudSlot>
    </>
  );
}
