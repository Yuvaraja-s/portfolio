/** How much of The Dive a device draws. Phones: fewer particles, lower meshes, no bloom. */
export type DiveQuality = {
  snow: number;
  bio: number;
  stars: number;
  shafts: number;
  bubbles: number;
  oceanSeg: number;
  surfaceSeg: number;
  seabedSeg: number;
  bloom: boolean;
};

const PHONE: DiveQuality = {
  snow: 400, bio: 300, stars: 2200, shafts: 12, bubbles: 220,
  oceanSeg: 160, surfaceSeg: 96, seabedSeg: 96, bloom: false,
};

const DESKTOP: DiveQuality = {
  snow: 1200, bio: 1400, stars: 4500, shafts: 22, bubbles: 520,
  oceanSeg: 256, surfaceSeg: 160, seabedSeg: 192, bloom: true,
};

export function diveQuality(isMobile: boolean): DiveQuality {
  return isMobile ? PHONE : DESKTOP;
}

/**
 * Whether the device is a phone, from its screen (not its window): a desktop
 * window dragged narrow keeps the desktop tier, so the scene is never rebuilt
 * mid-visit (and WebGL settings like antialias only apply at start anyway).
 */
export function isPhoneClass(screenWidth: number, screenHeight: number): boolean {
  return Math.min(screenWidth, screenHeight) < 768;
}
