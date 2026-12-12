import { useSyncExternalStore } from "react";

/**
 * The visitor's "pause motion" choice for the moving chapter pictures,
 * remembered between visits (localStorage "ys-motion": "1" paused).
 */
const KEY = "ys-motion";
type State = { paused: boolean };

const read = (): boolean => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

let state: State = { paused: read() };
const subs = new Set<() => void>();

export const motion = {
  get: (): State => state,
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
  toggle() {
    state = { paused: !state.paused };
    try {
      localStorage.setItem(KEY, state.paused ? "1" : "0");
    } catch {
      /* private mode: the choice lasts for this visit */
    }
    subs.forEach((f) => f());
  },
};

export function useMotion(): State {
  return useSyncExternalStore(motion.subscribe, motion.get, motion.get);
}
