/**
 * Switches for heavy effects, for tracking down device-only problems. Add
 * ?off=world to the address to turn the 3D world off (a still backdrop
 * instead), or ?off=all for everything. Without the parameter nothing changes.
 */
export type Switch = "world";

const off = new Set(
  (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("off") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

export const isOff = (name: Switch) => off.has(name) || off.has("all");
