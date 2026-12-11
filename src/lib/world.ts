/**
 * Shared, non-React runtime state for the 3D world.
 *
 * The WebGL scene reads this every frame, and DOM code writes to it
 * (pointer, hovered project accent, tour state). Using a plain mutable
 * object keeps 60fps reads free of React re-renders.
 */

import type { SceneState } from "../worlds/city/choreography";

/** Section ids in page order. Each one is a camera "station" in the world. */
export const SECTION_IDS = [
  "top",
  "about",
  "approach",
  "services",
  "stack",
  "projects",
  "experience",
  "education",
  "contact",
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

export const world = {
  /** Normalised pointer, -1..1 on both axes (y up). */
  pointer: { x: 0, y: 0 },
  /** Fractional station index, eased so the camera holds at each section. */
  station: 0,
  /** Accent colour from a hovered project card, or null for the default. */
  accent: null as string | null,
  /**
   * A softer accent for the whole scene: the project standing in the crate
   * while Work is on screen. Tints the horizon; hover accents still win.
   */
  sceneAccent: null as string | null,
  /** Key of the picked project while Work is on screen (its world in the multiverse), else null. */
  project: null as string | null,
  /** Key of the project row under the pointer, else null. */
  hoverProject: null as string | null,
  /**
   * The reader's place in chapter 04's project list, as an index into the
   * projects: fractional between two, projects.length past the list (the
   * multiverse's overview). Set by the Projects section; the city's camera
   * visits that project's structure.
   */
  projectFocus: 0,
  /** 0 at rest on a section, 1 mid-flight between two: drives zoom effects. */
  warp: 0,
  /**
   * 0 in the hero or mid-flight, 1 when parked on a content section: the
   * world dims its brightest effects while you read. Set by the city camera (readingAt).
   */
  reading: 0,
  /** True while the guided tour is running. */
  touring: false,
  /** Lightning in the city, 0..1, set by its weather each frame (post effects flare with it). */
  flash: 0,
  /** Chapter 01's entry, 0 → 1, advanced by the city's camera once the visitor has entered. */
  intro: 0,
  /** Spider Sense, 0 → 1: the pointer (or a long press) near the hero. */
  sense: 0,
  /** The last web shot: screen point in NDC and when (performance.now()), or null. */
  webShot: null as { x: number; y: number; t: number } | null,
  /** True while the 3D scene's camera is running. */
  sceneLive: false,
  /** The city's choreography state for this frame (camera, hero, weather, set), written by its camera director; null without the city. */
  scene: null as SceneState | null,
};

let pointerBound = false;

export function bindPointer() {
  if (pointerBound || typeof window === "undefined") return;
  pointerBound = true;
  window.addEventListener(
    "pointermove",
    (e) => {
      world.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      world.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    },
    { passive: true }
  );
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far below the top of the screen a tall section is parked: clear of the navbar. */
const NAV_OFFSET = 72;

/** Scroll offset (from the section's own box) that parks it: short ones centred, tall ones under the navbar. */
function parkedScroll(top: number, height: number, vh: number): number {
  return height < vh - 120 ? top + height / 2 - vh / 2 : top - NAV_OFFSET;
}

/**
 * The fractional station index for a probe line (scroll position + half a
 * screen) over the sections' boxes, in page order.
 *
 * While a section fills the viewport the index holds at that section's
 * integer value; in the gap between two sections it eases from one to the
 * next. A section's hold starts where the navbar links park it, so a jump
 * by link always reads as the destination. maxProbe is the probe at the
 * bottom of the page.
 */
export function stationAt(
  probe: number,
  vh: number,
  sections: { top: number; height: number }[],
  maxProbe = Infinity
): number {
  const holds = sections.map(({ top, height }) => {
    const half = Math.min(height, vh) / 2;
    // A section near the bottom may never reach centre: it holds from the furthest the page can scroll.
    const start = Math.min(top + half, parkedScroll(top, height, vh) + vh / 2, maxProbe);
    const end = Math.max(start, top + height - half);
    return [start, end] as const;
  });

  if (holds.length === 0) return 0;
  if (probe <= holds[0][1]) return 0;

  for (let i = 0; i < holds.length - 1; i++) {
    const [, end] = holds[i];
    const [nextStart, nextEnd] = holds[i + 1];
    if (probe <= nextStart) {
      const f = (probe - end) / Math.max(1, nextStart - end);
      return i + smooth(Math.min(1, Math.max(0, f)));
    }
    if (probe <= nextEnd) return i + 1;
  }

  return holds.length - 1;
}

/**
 * Maps the current scroll position to a fractional station index; see
 * stationAt. That plateau-then-glide shape is what makes the camera park at
 * each chapter and then glide down to the next one.
 */
export function readStation(): number {
  const vh = window.innerHeight;
  const sections: { top: number; height: number }[] = [];
  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    sections.push({ top: rect.top + window.scrollY, height: rect.height });
  }
  const maxProbe = document.documentElement.scrollHeight - vh / 2;
  return stationAt(window.scrollY + vh / 2, vh, sections, maxProbe);
}

/**
 * Scroll offset that frames a section nicely: short sections are centred,
 * tall ones are aligned under the navbar.
 */
export function sectionScrollTarget(id: string): number {
  const el = document.getElementById(id);
  if (!el) return 0;
  if (id === "top") return 0;
  const rect = el.getBoundingClientRect();
  return Math.max(0, parkedScroll(rect.top + window.scrollY, rect.height, window.innerHeight));
}
