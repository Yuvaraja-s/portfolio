/**
 * Decode-on-demand cache of film frames.
 *
 * Only the film in focus downloads: `want(film, i)` puts frame i first, then
 * fans out i±1, i±2… (every frame within ±24, every 4th beyond). `nearest`
 * returns the decoded frame of that film closest to i, so a fast scroll shows
 * a near frame, never a blank and never another film's frame.
 */
import { frameUrl, type Film } from "./films";

export type FrameCacheOptions = {
  fetchBitmap: (url: string) => Promise<ImageBitmap>;
  /** Decoded frames kept before the least recently used are closed. */
  max: number;
  /** Requests in flight at once. */
  concurrency: number;
  /** Site base, e.g. "/portfolio/". */
  base: string;
  /** Encoded width to fetch (pickWidth). */
  width: number;
};

export type FrameCache = {
  want(film: Film, i: number): void;
  nearest(film: Film, i: number): ImageBitmap | null;
  focus(film: Film | null): void;
  dispose(): void;
};

const NEAR = 24;
const STRIDE = 4;

/** Frame i first, then outward: every frame within ±NEAR, every STRIDE-th beyond. */
export function fanOut(frames: number, i: number): number[] {
  const out = [i];
  for (let d = 1; d < frames; d += d < NEAR ? 1 : STRIDE) {
    if (i + d < frames) out.push(i + d);
    if (i - d >= 0) out.push(i - d);
    if (i + d >= frames && i - d < 0) break;
  }
  return out;
}

export function createFrameCache(opts: FrameCacheOptions): FrameCache {
  const key = (film: Film, i: number) => `${film.name}:${i}`;
  const decoded = new Map<string, ImageBitmap>(); // insertion order = LRU order
  const inFlight = new Set<string>();
  let queue: { film: Film; i: number }[] = [];
  let focused: Film | null = null;
  let disposed = false;

  const touch = (k: string, b: ImageBitmap) => {
    decoded.delete(k);
    decoded.set(k, b);
  };

  const store = (k: string, b: ImageBitmap) => {
    touch(k, b);
    while (decoded.size > opts.max) {
      const [oldest, bm] = decoded.entries().next().value as [string, ImageBitmap];
      decoded.delete(oldest);
      bm.close();
    }
  };

  const pump = () => {
    while (!disposed && inFlight.size < opts.concurrency && queue.length) {
      const { film, i } = queue.shift()!;
      const k = key(film, i);
      if (decoded.has(k) || inFlight.has(k)) continue;
      inFlight.add(k);
      opts
        .fetchBitmap(frameUrl(opts.base, film, i, opts.width))
        .then(
          (b) => {
            if (disposed) b.close();
            else store(k, b);
          },
          () => undefined,
        )
        .finally(() => {
          inFlight.delete(k);
          pump();
        });
    }
  };

  return {
    want(film, i) {
      if (disposed || !focused || film.name !== focused.name) return;
      const at = Math.min(film.frames - 1, Math.max(0, Math.round(i)));
      queue = fanOut(film.frames, at)
        .filter((j) => !decoded.has(key(film, j)) && !inFlight.has(key(film, j)))
        .map((j) => ({ film, i: j }));
      pump();
    },
    nearest(film, i) {
      const at = Math.min(film.frames - 1, Math.max(0, Math.round(i)));
      for (let d = 0; d < film.frames; d++) {
        for (const j of d === 0 ? [at] : [at - d, at + d]) {
          if (j < 0 || j >= film.frames) continue;
          const b = decoded.get(key(film, j));
          if (b) {
            touch(key(film, j), b);
            return b;
          }
        }
      }
      return null;
    },
    focus(film) {
      focused = film;
      queue = [];
    },
    dispose() {
      disposed = true;
      queue = [];
      for (const b of decoded.values()) b.close();
      decoded.clear();
    },
  };
}
