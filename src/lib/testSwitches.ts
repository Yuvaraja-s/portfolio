/**
 * Switches for heavy effects, for tracking down device-only problems such as
 * the iPhone crash. Add ?off=shafts,snow to the address to turn those off, or
 * ?off=all for everything. Without the parameter nothing changes.
 *
 * - world: the 3D world behind the page (a still backdrop instead)
 * - shafts: light shafts in the shallows and the water layers below them
 *   (both large translucent planes)
 * - snow: drifting particles through the dive
 * - bio: bioluminescent specks in the deep
 * - waterline: the split view where the camera crosses the surface
 * - seabed: the rock floor at the bottom
 */
export type Switch = "world" | "shafts" | "snow" | "bio" | "waterline" | "seabed";

const off = new Set(
  (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("off") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

export const isOff = (name: Switch) => off.has(name) || off.has("all");
