/**
 * Test switches for tracking down device-only problems such as the iPhone
 * crash. Add ?off=world to the address to turn those features off.
 * Without the parameter nothing changes.
 *
 * - world: the 3D world behind the page (a still backdrop instead)
 * - cards: the 3D tilt and sway of cards
 */
const off = new Set(
  (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("off") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

export const isOff = (name: "world" | "cards") => off.has(name) || off.has("all");
