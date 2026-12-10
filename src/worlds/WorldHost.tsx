import { lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { intro } from "../lib/intro";
import { isOff } from "../lib/testSwitches";
import { useWorldChoice, type WorldKey } from "../lib/experience";
import DepthGauge from "./dive/DepthGauge";

type Lazy = LazyExoticComponent<ComponentType>;

/** Each world is its own chunk: only the chosen one is ever downloaded. */
const SCENES: Partial<Record<WorldKey, { scene: Lazy; backdrop: Lazy; hud: ComponentType }>> = {
  dive: {
    hud: DepthGauge,
    scene: lazy(() => import("./dive/DiveWorld")),
    backdrop: lazy(() => import("./dive/DiveBackdrop")),
  },
};

/** Renders the chosen world: its 3D scene, or its still backdrop when motion is off. */
export default function WorldHost() {
  const choice = useWorldChoice();
  const reduced = usePrefersReducedMotion();
  const still = reduced || isOff("world");
  const entry = SCENES[choice] ?? SCENES.dive!;

  // A still backdrop has nothing to wait for.
  useEffect(() => {
    if (still) intro.markWorldReady();
  }, [still]);

  const View = still ? entry.backdrop : entry.scene;
  const Hud = entry.hud;
  return (
    <>
      <Suspense fallback={null}>
        <View />
      </Suspense>
      <Hud />
    </>
  );
}
