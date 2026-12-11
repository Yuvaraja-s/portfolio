/** How much of the city a device draws. Shadows are off on every tier. */
export type CityQuality = {
  tier: "high" | "mid" | "low";
  /** Canvas device-pixel-ratio range. */
  dpr: [number, number];
  /** Rain streaks at full rain. */
  rain: number;
  /** Instanced towers in the skyline. */
  towers: number;
  bloom: boolean;
  /** Depth of field on the hero. */
  dof: boolean;
  /** Rooftop props on neighbouring roofs (the hero roof always has its own). */
  props: boolean;
};

const LOW: CityQuality = { tier: "low", dpr: [1, 1.5], rain: 3000, towers: 300, bloom: true, dof: false, props: false };
const MID: CityQuality = { tier: "mid", dpr: [1, 1.75], rain: 8000, towers: 600, bloom: true, dof: false, props: true };
const HIGH: CityQuality = { tier: "high", dpr: [1, 2], rain: 16000, towers: 900, bloom: true, dof: true, props: true };

/** Phones and weak desktops (≤ 2 cores) get the low tier; other desktops by core count. */
export function cityQuality(i: { phone: boolean; cores: number; dpr: number }): CityQuality {
  if (i.phone || i.cores <= 2) return LOW;
  return i.cores >= 8 ? HIGH : MID;
}

/**
 * Whether the device is a phone, from its screen (not its window): a desktop
 * window dragged narrow keeps the desktop tier, so the scene is never rebuilt
 * mid-visit.
 */
export function isPhoneClass(screenWidth: number, screenHeight: number): boolean {
  return Math.min(screenWidth, screenHeight) < 768;
}
