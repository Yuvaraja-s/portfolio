import { useSyncExternalStore } from "react";

/**
 * Which world the visitor sees the portfolio in. The content is shared; a
 * world is only the scene, camera path, colour and sound around it.
 */
export type WorldKey = "studio" | "city" | "blueprint" | "request";

export const WORLDS: Record<WorldKey, { label: string; ready: boolean }> = {
  studio: { label: "Studio", ready: true },
  city: { label: "The Dark Web", ready: true },
  blueprint: { label: "Blueprint to Production", ready: false },
  request: { label: "Request Lifecycle", ready: false },
};

const DEFAULT: WorldKey = "studio";
const KEY = "ys-world";

const isReady = (v: string | null | undefined): v is WorldKey =>
  !!v && Object.prototype.hasOwnProperty.call(WORLDS, v) && WORLDS[v as WorldKey].ready;

/** A ready ?world= wins, then a ready stored choice, then the default. */
export function parseWorld(search: string, stored: string | null): WorldKey {
  const fromUrl = new URLSearchParams(search).get("world");
  if (isReady(fromUrl)) return fromUrl;
  if (isReady(stored)) return stored;
  return DEFAULT;
}

function readStored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

let current: WorldKey =
  typeof window === "undefined" ? DEFAULT : parseWorld(window.location.search, readStored());
const listeners = new Set<() => void>();

export const experience = {
  get: () => current,
  set(next: WorldKey) {
    if (!WORLDS[next]?.ready || next === current) return;
    current = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the choice just isn't remembered */
    }
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function useWorldChoice(): WorldKey {
  return useSyncExternalStore(experience.subscribe, experience.get, experience.get);
}
