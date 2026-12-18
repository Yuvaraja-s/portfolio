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

/** How much the match camera holds, by timeline time: all through the intro and chapter 01, gone as chapter 02's move gets under way. */
export const matchWeight = (time: number) => 1 - smooth(INTRO_SPAN + 0.1, INTRO_SPAN + 0.6, time);
