import { useSyncExternalStore } from "react";
import { world } from "./world";

/**
 * World moods: a colour grade for the 3D night. Each sets the sky overhead,
 * the horizon haze and the moon. All stay inside Ruby & Platinum.
 */
export const MOODS = {
  noir: { label: "Noir", zenith: "#040507", horizon: "#10141c", moon: "#eef2f7", fog: "#0c0f15" },
  dusk: { label: "Ruby dusk", zenith: "#060308", horizon: "#2a0a14", moon: "#f4dfe3", fog: "#170a0f" },
  dawn: { label: "Platinum dawn", zenith: "#0a0d13", horizon: "#343b48", moon: "#ffffff", fog: "#1a1e26" },
} as const;

export type MoodKey = keyof typeof MOODS;
export const MOOD_KEYS = Object.keys(MOODS) as MoodKey[];

const KEY = "ys-mood";
const saved = typeof localStorage !== "undefined" ? (localStorage.getItem(KEY) as MoodKey | null) : null;
let current: MoodKey = saved && saved in MOODS ? saved : "noir";
world.mood = current;
const listeners = new Set<() => void>();

export const mood = {
  get: () => current,
  set(next: MoodKey) {
    current = next;
    world.mood = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the choice just isn't remembered */
    }
    listeners.forEach((l) => l());
  },
  cycle() {
    mood.set(MOOD_KEYS[(MOOD_KEYS.indexOf(current) + 1) % MOOD_KEYS.length]);
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useMood(): MoodKey {
  return useSyncExternalStore(mood.subscribe, mood.get, mood.get);
}
