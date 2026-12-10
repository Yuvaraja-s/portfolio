/**
 * Test switches for tracking down device-only problems such as the iPhone
 * crash. Add ?off=world,lab to the address to turn those features off.
 * Without the parameter nothing changes.
 *
 * - world: the 3D world behind the page (a still backdrop instead)
 * - lab:   the Stack Lab 3D machine
 * - cards: the 3D tilt and sway of cards
 */
const off = new Set(
  (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("off") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

export const isOff = (name: "world" | "lab" | "cards") => off.has(name) || off.has("all");
