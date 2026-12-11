import { useEffect } from "react";
import { useEntered } from "../lib/intro";
import { profile } from "../data/resume";
import { LITE_DEVICE } from "../lib/device";
import { preloadGuideSprites } from "../components/tour/GuideSprite";

/**
 * Once the visitor is in, quietly fetch the tour guide's code and 3D model
 * while the browser is idle, so the guide is ready the moment the tour starts.
 */
export function useWarmTourGuide() {
  const entered = useEntered();
  useEffect(() => {
    if (!entered) return;
    const idle = window.requestIdleCallback
      ? (cb: () => void) => window.requestIdleCallback(cb)
      : (cb: () => void) => window.setTimeout(cb, 1500);
    const id = idle(() => {
      void import("../components/tour/TourRig").catch(() => undefined);
      if (LITE_DEVICE) return preloadGuideSprites();
      import("../components/tour/AvatarStage")
        .then((m) => m.checkAvatarModel(profile.avatarModelUrl))
        .then((ok) => {
          // Fills the HTTP cache; the loader then reads the model from there.
          if (ok) void fetch(profile.avatarModelUrl).catch(() => undefined);
        })
        .catch(() => undefined);
    });
    return () => {
      if (window.cancelIdleCallback && typeof id === "number") window.cancelIdleCallback(id);
    };
  }, [entered]);
}
