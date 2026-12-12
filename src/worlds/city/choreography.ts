import gsap from "gsap";
import { MULTIVERSE_ORIGIN } from "./multiverse";

/**
 * The one timeline behind the city: every camera move, hero beat, weather
 * change and set swap is a tween on a plain SceneState, keyed so that
 * station n (the n-th section in SECTION_IDS) sits at time INTRO_SPAN + n.
 * The camera director seeks it from the scroll position every frame, so
 * scrolling back plays the same path backwards and a jump lands on the
 * same state as scrolling there.
 */

export type HeroState = "hidden" | "swing" | "land" | "crouch" | "idle" | "crawl" | "jump" | "webShot" | "heroPose" | "transition";
/** rain 0–1, fog = FogExp2 density, storm 0–1 (lightning, wind), tint = key light colour (linear 0–1). */
export type Weather = { rain: number; fog: number; storm: number; tint: [number, number, number] };
export type SceneState = {
  camPos: [number, number, number];
  camTarget: [number, number, number];
  /** Vertical field of view in degrees. */
  fov: number;
  /** Camera roll about its view axis, radians. */
  roll: number;
  hero: HeroState;
  /** The hero's feet, world units (metres). */
  heroPos: [number, number, number];
  /** The hero's facing about +y, radians; 0 faces +z. */
  heroYaw: number;
  /** Which of SWING_ANCHORS the hero's swing web hangs from; 0 = none. */
  anchor: number;
  weather: Weather;
  /** 0 the city, 1 the underground lab, 2 the multiverse. */
  set: 0 | 1 | 2;
  /** The portal disc, 0 closed → 1 filling the view. */
  portal: number;
  /** Black over the scene, 0 → 1. */
  fade: number;
};
type V3 = [number, number, number];

import { INTRO_BEATS, INTRO_SPAN } from "./beats";

// Kept here too: the rest of the city imports them from the choreography.
export { INTRO_BEATS, INTRO_SPAN };
/** The hero's roof: a ROOF_SIZE square centred on the origin, its top at ROOF_Y. Chapter 02 crawls down its +z face. */
export const ROOF_Y = 60;
export const ROOF_SIZE = 26;
/** Floor centre of the underground lab (chapter 03) and the spot its portal opens. */
export const LAB_ORIGIN: V3 = [0, -120, 0];
export const LAB_PORTAL: V3 = [0, -117.5, -8];
/** Where the multiverse floats (chapter 04): defined with its structures. */
export { MULTIVERSE_ORIGIN };

const r4 = (n: number) => Math.round(n * 1e4) / 1e4;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const deg = (d: number) => (d * Math.PI) / 180;
const put = (dst: V3, x: number, y: number, z: number) => {
  // Rounded like GSAP's own writes, so a reversed tween restores exactly what was there.
  dst[0] = r4(x);
  dst[1] = r4(y);
  dst[2] = r4(z);
};
const bezier = (a: V3, c: V3, b: V3, u: number, dst: V3) => {
  const k0 = (1 - u) * (1 - u), k1 = 2 * u * (1 - u), k2 = u * u;
  put(dst, k0 * a[0] + k1 * c[0] + k2 * b[0], k0 * a[1] + k1 * c[1] + k2 * b[1], k0 * a[2] + k1 * c[2] + k2 * b[2]);
};

/**
 * Where the swing webs hang from: index 1, the intro swing (a top corner of
 * the 93 m tower ahead of it); 2, the final swing (the 102 m tower beyond
 * the hero's roof). Both are corners of towers that layoutSkyline places at
 * every quality tier (choreography.test checks).
 */
export const SWING_ANCHORS: (V3 | null)[] = [null, [-37.88, 93.18, -63.13], [56.23, 101.81, -99.08]];

const CITY_TINT: V3 = [0.7, 0.76, 1];
const LAB_TINT: V3 = [1, 0.32, 0.3];
const MULTI_TINT: V3 = [0.78, 0.46, 1];

export function createScene(): SceneState {
  return {
    camPos: [-30, 84, 240],
    camTarget: [-30, 78, 150],
    fov: 60,
    roll: 0,
    hero: "hidden",
    heroPos: [-46, 88, 34],
    heroYaw: 2.2,
    anchor: 0,
    weather: { rain: 0.35, fog: 0.005, storm: 0, tint: [...CITY_TINT] },
    set: 0,
    portal: 0,
    fade: 1,
  };
}

/** Timeline time for a scroll station and intro progress: the intro plays only while the reader is still at the top. */
export function timeAt(station: number, intro: number): number {
  return intro < 1 && station < 0.02 ? intro * INTRO_SPAN : INTRO_SPAN + station;
}

/** The whole choreography as one paused timeline over `s`; duration INTRO_SPAN + 8. */
export function buildTimeline(s: SceneState): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut", lazy: false } });
  const I = INTRO_SPAN;
  const w = s.weather;
  // GSAP keeps its bookkeeping on each target as `_gsap`; hidden, so the state stays plain data to read, copy and compare.
  for (const t of [s, w, s.camPos, s.camTarget, s.heroPos, w.tint] as object[])
    if (!Object.prototype.hasOwnProperty.call(t, "_gsap")) Object.defineProperty(t, "_gsap", { value: undefined, writable: true, enumerable: false, configurable: true });

  // Tuples tween per index; wrapping them in an array stops GSAP reading them as a list of targets.
  const move = (v: V3, to: V3, at: number, duration: number, ease?: string) =>
    tl.to([v], { 0: to[0], 1: to[1], 2: to[2], duration, ...(ease && { ease }) }, at);
  const cut = (v: V3, to: V3, at: number) => tl.set([v], { 0: to[0], 1: to[1], 2: to[2] }, at);
  const to = (vars: Partial<Pick<SceneState, "fov" | "roll" | "heroYaw" | "portal" | "fade">>, at: number, duration: number, ease?: string) =>
    tl.to(s, { ...vars, duration, ...(ease && { ease }) }, at);
  const hero = (state: HeroState, at: number) => tl.set(s, { hero: state }, at);
  const scene = (set: 0 | 1 | 2, at: number) => tl.set(s, { set }, at);
  const weather = (v: Omit<Weather, "tint">, tint: V3, at: number, duration = 0) => {
    if (duration) {
      tl.to(w, { ...v, duration }, at);
      move(w.tint, tint, at, duration);
    } else {
      tl.set(w, v, at);
      cut(w.tint, tint, at);
    }
  };
  /** A curved move: fn writes the state for u 0 → 1. */
  const path = (at: number, duration: number, ease: string, fn: (u: number) => void) => {
    const p = { u: 0 };
    tl.to(p, { u: 1, duration, ease, onUpdate: () => fn(p.u) }, at);
  };
  /** Camera round `c` at radius r and height y, from angle a to b (degrees, x→z), looking at c. */
  const orbit = (c: V3, r: [number, number], y: [number, number], a: number, b: number, at: number, duration: number, ease: string) =>
    path(at, duration, ease, (u) => {
      const t = deg(a + (b - a) * u), rr = r[0] + (r[1] - r[0]) * u;
      put(s.camPos, c[0] + rr * Math.cos(t), y[0] + (y[1] - y[0]) * u, c[2] + rr * Math.sin(t));
      put(s.camTarget, c[0], c[1], c[2]);
    });
  const heroArc = (a: V3, c: V3, b: V3, at: number, duration: number, ease: string) =>
    path(at, duration, ease, (u) => bezier(a, c, b, u, s.heroPos));

  const roofTop: V3 = [0, ROOF_Y, 0];
  const chest: V3 = [0, ROOF_Y + 1.3, 0];
  const face = ROOF_SIZE / 2 + 0.3;

  // ── 01 The Awakening (intro): black → rain → between the towers → the hero swings in, lands, rises; the camera orbits.
  to({ fade: 0 }, 0.15, 1.05, "power1.out");
  weather({ rain: 1, fog: 0.004, storm: 0 }, CITY_TINT, 0, 1.5);
  to({ roll: -0.06 }, 0, 1.4);
  to({ roll: 0 }, 1.4, 1.4);
  move(s.camPos, [-14, 66, 16], 0, 2.8, "power2.out");
  to({ fov: 50 }, 0, 3);
  const B = INTRO_BEATS;
  // The camera finds the hero before it swings, then follows the arc down to the roof, so the swing-in is always on screen.
  const ARC: [V3, V3] = [[-46, 88, 34], [-24, 58, 18]];
  move(s.camTarget, ARC[0], 0, B.swing, "power2.inOut");
  path(B.swing, B.land - B.swing, "sine.in", (u) => bezier(ARC[0], ARC[1], roofTop, u, s.camTarget));
  hero("swing", B.swing);
  tl.set(s, { anchor: 1 }, B.swing);
  heroArc(ARC[0], ARC[1], roofTop, B.swing, B.land - B.swing, "sine.in");
  hero("land", B.land);
  tl.set(s, { anchor: 0 }, B.land);
  hero("crouch", B.crouch);
  to({ heroYaw: 0.6 }, B.land, 1.5);
  hero("idle", B.idle);
  move(s.camPos, [7.2 * Math.cos(deg(135)), 62.6, 7.2 * Math.sin(deg(135))], 2.8, 1.4);
  move(s.camTarget, chest, B.land, B.orbit - B.land);
  orbit(chest, [7.2, 7.2], [62.6, 62.6], 135, -5, B.orbit, I - B.orbit, "power1.inOut");
  to({ fov: 44 }, B.orbit, I - B.orbit);

  // ── 01 → 02: step off the roof and crawl down the tower's face; the camera rounds the corner and rolls with the wall.
  hero("jump", I + 0.15);
  heroArc(roofTop, [0, 64, 9], [0, ROOF_Y - 3, face], I + 0.15, 0.4, "sine.inOut");
  to({ heroYaw: Math.PI }, I + 0.15, 0.4);
  hero("crawl", I + 0.55);
  move(s.heroPos, [0, 46, face], I + 0.55, 0.45);
  const fromOrbit: V3 = [r4(7.2 * Math.cos(deg(-5))), 62.6, r4(7.2 * Math.sin(deg(-5)))];
  path(I + 0.1, 0.9, "power2.inOut", (u) => bezier(fromOrbit, [20, 68, 20], [6.5, 49.5, face + 8.7], u, s.camPos));
  move(s.camTarget, [0, 46.6, face], I + 0.1, 0.9, "power2.inOut");
  to({ roll: deg(-20) }, I + 0.4, 0.6);
  to({ fov: 48 }, I + 0.1, 0.9);

  // ── 02 The Origin: About → Approach, further down the face.
  move(s.heroPos, [0, 33, face], I + 1, 1);
  move(s.camPos, [-5.5, 36.5, face + 8.2], I + 1, 1);
  move(s.camTarget, [0, 33.6, face], I + 1, 1);

  // ── 02 → 03: push off the wall, black, drop into the lab.
  hero("jump", I + 2.1);
  heroArc([0, 33, face], [0, 30, face + 6], [0, 20, face + 9], I + 2.1, 0.35, "sine.in");
  move(s.camPos, [-3, 30, face + 17], I + 2.05, 0.4);
  move(s.camTarget, [0, 18, face + 7], I + 2.05, 0.4);
  to({ fade: 1 }, I + 2.3, 0.2, "power1.in");
  const lab = (v: V3) => add(LAB_ORIGIN, v);
  scene(1, I + 2.5);
  cut(s.heroPos, lab([0, 4, 0]), I + 2.5);
  cut(s.camPos, lab([-6, 2.5, 9]), I + 2.5);
  cut(s.camTarget, lab([0, 1.2, 0]), I + 2.5);
  tl.set(s, { roll: 0, fov: 50, heroYaw: 0.3 }, I + 2.5);
  weather({ rain: 0, fog: 0.002, storm: 0 }, LAB_TINT, I + 2.5);
  move(s.heroPos, lab([0, 0, 0]), I + 2.5, 0.2, "power2.in");
  hero("land", I + 2.7);
  hero("crouch", I + 2.8);
  hero("idle", I + 3.0);
  to({ fade: 0 }, I + 2.5, 0.3, "power1.out");
  move(s.camPos, lab([-3.2, 1.9, 6.4]), I + 2.5, 0.5);

  // ── 03 The Lab: Services → Stack, round the lab; a web shot at the holo panels.
  orbit(lab([0, 1.2, 0]), [7.16, 6.5], [LAB_ORIGIN[1] + 1.9, LAB_ORIGIN[1] + 2.4], 117, 40, I + 3, 1, "sine.inOut");
  hero("webShot", I + 3.35);
  hero("idle", I + 3.7);
  to({ heroYaw: -0.9 }, I + 3.2, 0.6);

  // ── 03 → 04: a web shot at the portal; it opens and the camera goes through into the multiverse.
  hero("webShot", I + 4.1);
  to({ heroYaw: Math.PI }, I + 4, 0.3);
  move(s.camPos, lab([1.5, 2.2, 5]), I + 4, 0.5);
  move(s.camTarget, LAB_PORTAL, I + 4, 0.5);
  hero("transition", I + 4.45);
  to({ portal: 1 }, I + 4.15, 0.7, "power2.in");
  move(s.camPos, add(LAB_PORTAL, [0, 0, 0.5]), I + 4.5, 0.35, "power2.in");
  to({ fov: 70 }, I + 4.5, 0.35, "power2.in");
  const mv = (v: V3) => add(MULTIVERSE_ORIGIN, v);
  scene(2, I + 4.85);
  cut(s.camPos, mv([0, 4, 26]), I + 4.85);
  cut(s.camTarget, mv([0, 2, 0]), I + 4.85);
  cut(s.heroPos, mv([0, 0, 12]), I + 4.85);
  tl.set(s, { heroYaw: 0 }, I + 4.85);
  weather({ rain: 0, fog: 0.0012, storm: 0 }, MULTI_TINT, I + 4.85);
  hero("idle", I + 4.95);
  to({ fov: 52 }, I + 4.85, 0.15, "power2.out");
  move(s.camPos, mv([-4, 6, 20]), I + 4.85, 0.15, "power2.out");

  // ── 04 → 05: the portal closes behind us, back on the hero's roof; the storm builds; hero pose.
  move(s.camPos, mv([0, 3, 34]), I + 5.1, 0.3);
  scene(0, I + 5.4);
  cut(s.camPos, [9, 61, 10], I + 5.4);
  cut(s.camTarget, [0, 62.4, 0], I + 5.4);
  cut(s.heroPos, roofTop, I + 5.4);
  tl.set(s, { heroYaw: 0.7 }, I + 5.4);
  weather({ rain: 1, fog: 0.004, storm: 0 }, CITY_TINT, I + 5.4);
  hero("transition", I + 5.4);
  hero("heroPose", I + 5.75);
  to({ portal: 0 }, I + 5.4, 0.45, "power2.out");
  tl.to(w, { storm: 0.9, duration: 1.6, ease: "none" }, I + 5.4);
  move(s.camPos, [5.2, 60.6, 6.4], I + 5.4, 0.6);
  to({ fov: 40 }, I + 5.4, 0.6);

  // ── 05 The Final Mission: Experience → Education, a low orbit as lightning starts.
  orbit([0, 62.4, 0], [8.25, 11], [60.6, 63.5], 51, -30, I + 6, 1, "sine.inOut");

  // ── 05 → 06 The Final Swing: the camera pulls back over the city as the hero swings away; fade behind the contact UI.
  hero("jump", I + 7.15);
  hero("swing", I + 7.35);
  tl.set(s, { anchor: 2 }, I + 7.35);
  // Out along the x = 30 street, under anchor 2 and up past it: clear of every tower (the old end, [70, 95, −110], was inside the 107 m one).
  heroArc(roofTop, [26, 55, -60], [30, 100, -110], I + 7.15, 0.85, "sine.inOut");
  to({ heroYaw: 2.5 }, I + 7.15, 0.4);
  move(s.camPos, [36, 128, 150], I + 7.05, 0.95, "power2.inOut");
  move(s.camTarget, [10, 70, -40], I + 7.05, 0.95, "power2.inOut");
  to({ fov: 55 }, I + 7.05, 0.95);
  to({ fade: 0.85 }, I + 7.45, 0.55, "power1.in");

  tl.set({}, {}, I + 8); // pins the duration to the last station
  return tl;
}

/** Camera positions sampled along the timeline (for layout checks: the camera must never be inside a tower). */
export function sampleCamera(step = 0.05): { t: number; pos: V3; set: 0 | 1 | 2 }[] {
  const s = createScene();
  const tl = buildTimeline(s);
  const out: { t: number; pos: V3; set: 0 | 1 | 2 }[] = [];
  for (let t = 0; t <= INTRO_SPAN + 8 + 1e-9; t += step) {
    tl.time(t);
    out.push({ t, pos: [...s.camPos], set: s.set });
  }
  tl.kill();
  return out;
}
