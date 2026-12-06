import { useSyncExternalStore } from "react";

/**
 * Boot sequence state: the 3D world reports when it has rendered, and the
 * preloader reports when the visitor has entered, so intro animations play
 * when they can actually be seen.
 */
let worldReady = false;
let entered = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const intro = {
  subscribe,
  isWorldReady: () => worldReady,
  hasEntered: () => entered,
  markWorldReady() {
    if (worldReady) return;
    worldReady = true;
    emit();
  },
  markEntered() {
    if (entered) return;
    entered = true;
    emit();
  },
};

export const useWorldReady = () => useSyncExternalStore(subscribe, intro.isWorldReady, intro.isWorldReady);
export const useEntered = () => useSyncExternalStore(subscribe, intro.hasEntered, intro.hasEntered);
