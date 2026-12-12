import type { HeroState } from "../worlds/city/choreography";

/**
 * Switches for heavy effects, for tracking down device-only problems. Add
 * ?off=world to the address to turn the 3D world off (a still backdrop
 * instead), ?off=fx for the city without its glow and depth of field, or
 * ?off=all for everything. ?off=media draws the old all-3D city instead of the
 * photographic chapter pictures. Without the parameter nothing changes.
 */
export type Switch = "world" | "fx" | "media";

const off = new Set(
  (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("off") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

export const isOff = (name: Switch) => off.has(name) || off.has("all");

const HERO_STATES: HeroState[] = ["hidden", "swing", "land", "crouch", "idle", "crawl", "jump", "webShot", "heroPose", "transition"];
const heroParam = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("heroState");

/** ?heroState=crawl holds the city's hero in one state, for checking each clip. Null without the parameter. */
export const heroStateOverride = (): HeroState | null => (HERO_STATES.includes(heroParam as HeroState) ? (heroParam as HeroState) : null);
