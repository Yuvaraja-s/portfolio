/**
 * Shared, non-React runtime state for the 3D world.
 *
 * The WebGL scene reads this every frame, and DOM code writes to it
 * (pointer, hovered project accent, tour state). Using a plain mutable
 * object keeps 60fps reads free of React re-renders.
 */

/** Section ids in page order. Each one is a camera "station" in the world. */
export const SECTION_IDS = [
  "top",
  "about",
  "services",
  "stack",
  "experience",
  "projects",
  "approach",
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
  /** Key of the picked project while Work is on screen (its light on the seabed), else null. */
  project: null as string | null,
  /** Key of the project row under the pointer, else null. */
  hoverProject: null as string | null,
  /** 0 at rest on a section, 1 mid-flight between two: drives zoom effects. */
  warp: 0,
  /**
   * 0 in the hero or mid-flight, 1 when parked on a content section: the
   * world dims its brightest effects while you read. Set by CameraRig.
   */
  reading: 0,
  /** True while the guided tour is running. */
  touring: false,
  /** Current depth in metres (0 at the surface, negative below). Set by the Dive. */
  depth: 0,
  /** 0 with the camera above the water, 1 once fully under it. Set by the Dive. */
  under: 0,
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

/**
 * Maps the current scroll position to a fractional station index.
 *
 * While a section fills the viewport the index holds at that section's
 * integer value; in the gap between two sections it eases from one to the
 * next. That plateau-then-glide shape is what makes the camera feel like it
 * parks at each chapter and then flies to the next one.
 */
export function readStation(): number {
  const vh = window.innerHeight;
  const probe = window.scrollY + vh / 2;
  const holds: [number, number][] = [];

  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const half = Math.min(rect.height, vh) / 2;
    const start = top + half;
    const end = Math.max(start, top + rect.height - half);
    holds.push([start, end]);
  }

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
 * Scroll offset that frames a section nicely: short sections are centred,
 * tall ones are aligned under the navbar.
 */
export function sectionScrollTarget(id: string): number {
  const el = document.getElementById(id);
  if (!el) return 0;
  if (id === "top") return 0;
  const rect = el.getBoundingClientRect();
  const top = rect.top + window.scrollY;
  const vh = window.innerHeight;
  if (rect.height < vh - 120) return Math.max(0, top + rect.height / 2 - vh / 2);
  return Math.max(0, top - 72);
}
