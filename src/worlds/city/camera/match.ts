import { INTRO_SPAN } from "../choreography";

type V3 = [number, number, number];

/**
 * A chapter video's own camera, so the live hero can be drawn into the
 * picture: pos and target relative to the spot the hero stands on (the
 * choreography's roof top), in the site's metres, y up; vfov in degrees;
 * aspect the video's width / height.
 */
export type VideoCam = { pos: V3; target: V3; vfov: number; aspect: number };

/**
 * Chapter 01: the rooftop video was made from the Blender shot
 * art/blender/shots/ch1_rooftop.py (camera at (10, 2.3, 102.3) looking at
 * (-26, 202, 44), 28 mm on a 36 mm back), and kept its framing. The hero
 * stands on the neighbour's roof left of the water tank, Blender (15, 37, 86).
 * Blender (x, y, z) is the site's (x, z, -y).
 */
export const MATCH_CH1: VideoCam = {
  pos: [-5, 16.3, 34.7],
  target: [-41, -42, -165],
  vfov: (2 * Math.atan(36 * (9 / 16) / 2 / 28) * 180) / Math.PI,
  aspect: 16 / 9,
};

/**
 * Chapter 02: the street video, from art/blender/shots/ch2_facade.py (eye
 * (11, -4, 22), 5° left of +y and 35° down, 24 mm), with the brick face on
 * Blender's x = 0 plane. The site's wall is the hero roof's +z face, so the
 * map turns Blender (x, y, z) into the site's (y, z, x) about the anchor:
 * Blender (0.3, 14, 17) on the brick is the crawl's start, site (0, 46, face).
 */
export const MATCH_CH2: VideoCam = {
  pos: [-18, 5, 10.7],
  target: [-1.6795, -6.4715, 9.2716],
  vfov: (2 * Math.atan(36 * (9 / 16) / 2 / 24) * 180) / Math.PI,
  aspect: 16 / 9,
};

/**
 * Chapter 05: the storm video, from art/blender/shots/ch5_storm.py (28 mm,
 * 16.7° right of +y and 7° down), the camera eased 2.8 m back along the stone
 * ledge it stands on (far too little to shift the city beyond it) so the hero
 * can stand on the ledge's end, Blender (15.1, -0.6, 90.45), in the
 * foreground with its feet just under the frame. Nothing else in the site's
 * world lines up with this video, so the map is free to turn: Blender (x, y)
 * turns 42.75° into the site's (x, z), which faces the hero's yaw (0.7) down
 * the avenue toward the lightning.
 */
export const MATCH_CH5: VideoCam = {
  pos: [-2.3412, 1.55, -1.6488],
  target: [40.3969, -4.5435, 23.5765],
  vfov: (2 * Math.atan(36 * (9 / 16) / 2 / 28) * 180) / Math.PI,
  aspect: 16 / 9,
};

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * The camera that shows the world exactly as the video shows it on a w×h
 * screen. The video covers the screen (object-fit: cover, object-position
 * focus × 100% 50%), so a narrower screen crops its sides and a wider one its
 * top and bottom; the returned aim and vertical field of view frame that crop.
 */
export function matchView(cam: VideoCam, spot: V3, w: number, h: number, focus: number): { pos: V3; target: V3; fov: number } {
  const pos: V3 = [spot[0] + cam.pos[0], spot[1] + cam.pos[1], spot[2] + cam.pos[2]];
  const f = norm(sub(cam.target, cam.pos));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const narrow = w / h < cam.aspect;
  const dispW = narrow ? cam.aspect * h : w;
  const dispH = narrow ? h : w / cam.aspect;
  const offX = narrow ? (dispW - w) * focus : 0;
  const offY = narrow ? 0 : (dispH - h) * 0.5;
  // The video's optical centre on screen, and the screen centre's offset from it, in pixels.
  const focal = dispH / 2 / Math.tan(((cam.vfov / 2) * Math.PI) / 180);
  const px = w / 2 - (dispW / 2 - offX);
  const py = h / 2 - (dispH / 2 - offY);
  const dir: V3 = [0, 1, 2].map((k) => f[k] + (r[k] * px) / focal - (u[k] * py) / focal) as V3;
  const d = 100;
  return {
    pos,
    target: [pos[0] + dir[0] * d, pos[1] + dir[1] * d, pos[2] + dir[2] * d],
    fov: (2 * Math.atan(h / 2 / focal) * 180) / Math.PI,
  };
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How much chapter 01's match camera holds, by timeline time: all through the intro and chapter 01, gone as chapter 02's move gets under way. */
export const matchWeight = (time: number) => 1 - smooth(INTRO_SPAN + 0.1, INTRO_SPAN + 0.6, time);

const FACE = 26 / 2 + 0.3;
/** Each chapter video's camera, the site point it is anchored to, the video's crop focus, and when it holds. */
const MATCHES: { cam: VideoCam; spot: V3; focus: number; weight: (time: number) => number }[] = [
  { cam: MATCH_CH1, spot: [0, 60, 0], focus: 0.7, weight: matchWeight },
  {
    cam: MATCH_CH2,
    spot: [0, 46, FACE],
    focus: 0.3,
    // In once the hero is round the corner and on the wall; out as it pushes off for the lab.
    weight: (t) => smooth(INTRO_SPAN + 0.6, INTRO_SPAN + 0.95, t) * (1 - smooth(INTRO_SPAN + 2.0, INTRO_SPAN + 2.3, t)),
  },
  {
    cam: MATCH_CH5,
    spot: [0, 60, 0],
    focus: 0.3,
    // Cut in with the cut back from the multiverse; out as the camera pulls back for the swing away.
    weight: (t) => smooth(INTRO_SPAN + 5.39, INTRO_SPAN + 5.4, t) * (1 - smooth(INTRO_SPAN + 7.05, INTRO_SPAN + 7.4, t)),
  },
];

/** The video camera that holds at this timeline time and its weight (0–1), or null when the choreography's own camera has the view. */
export function matchAt(time: number): { cam: VideoCam; spot: V3; focus: number; w: number } | null {
  let best: { cam: VideoCam; spot: V3; focus: number; w: number } | null = null;
  for (const m of MATCHES) {
    const w = m.weight(time);
    if (w > 0 && (!best || w > best.w)) best = { cam: m.cam, spot: m.spot, focus: m.focus, w };
  }
  return best;
}
