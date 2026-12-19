/** Whether a 3D island may run: anything but the studio's still mode, on a capable, willing device. */
export function islandLive(o: { studio: string | undefined; reduced: boolean; gl: boolean; saveData: boolean }): boolean {
  return o.studio !== "still" && !o.reduced && o.gl && !o.saveData;
}

/**
 * Whether a section lays out for its 3D piece (`data-can`): whenever the piece
 * may run, mounted or not, so scrolling never reflows the page; plain again
 * for good once the piece has failed.
 */
export function islandCan(o: { live: boolean; failed: boolean }): boolean {
  return o.live && !o.failed;
}

let gl: boolean | undefined;

/** True when this browser can make a WebGL context. Asked once; the test context is released at once. */
export function hasWebGL(): boolean {
  if (gl !== undefined) return gl;
  if (typeof document === "undefined") return (gl = false);
  try {
    const c = document.createElement("canvas");
    const ctx = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    gl = !!ctx;
    ctx?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    gl = false;
  }
  return gl;
}

export type IslandRect = { id: string; top: number; bottom: number };

/**
 * Which WebGL island gets the one live slot: the one showing most of itself
 * on screen; when none shows, the one nearest the screen. Phones only keep one
 * GL context alive at a time this way.
 */
export function nearestIsland(rects: IslandRect[], vh: number): string | null {
  let best: string | null = null;
  let bestShow = -1;
  let bestGap = Infinity;
  for (const r of rects) {
    const show = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    const gap = show > 0 ? 0 : Math.min(Math.abs(r.top - vh), Math.abs(r.bottom));
    if (show > bestShow || (show === bestShow && gap < bestGap)) {
      best = r.id;
      bestShow = show;
      bestGap = gap;
    }
  }
  return best;
}

type Entry = { el: HTMLElement; set: (on: boolean) => void };
const entries = new Map<string, Entry>();
let raf = 0;

function decide() {
  raf = 0;
  const vh = window.innerHeight;
  const rects: IslandRect[] = [];
  entries.forEach((e, id) => {
    const b = e.el.getBoundingClientRect();
    rects.push({ id, top: b.top, bottom: b.bottom });
  });
  const win = nearestIsland(rects, vh);
  entries.forEach((e, id) => e.set(id === win));
}

function schedule() {
  if (!raf) raf = requestAnimationFrame(decide);
}

/** Enter the race for the single live WebGL slot; returns the way out. */
export function claimSlot(id: string, el: HTMLElement, set: (on: boolean) => void): () => void {
  if (entries.size === 0) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
  }
  entries.set(id, { el, set });
  schedule();
  return () => {
    entries.delete(id);
    if (entries.size === 0) {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    } else schedule();
  };
}
