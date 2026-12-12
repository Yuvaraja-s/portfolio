import manifest from "./city2.json";

/** One chapter's pre-rendered picture, as the art pipeline's manifest describes it. */
export type Chapter2 = { n: number; focus: number; copy: "left" | "right" | "center"; video: boolean };

const CHAPTERS = manifest.chapters as Chapter2[];
const WIDTHS = manifest.widths;

export type ChapterMediaSrc = {
  avif: string;
  webp: string;
  avifSet: string;
  webpSet: string;
  mp4?: string;
  webm?: string;
  /** The subject's x in the frame (0..1), used as object-position so narrow screens keep it. */
  focus: number;
};

/** The files for chapter n (1-based) under the site's base path. */
export function mediaFor(n: number, base: string): ChapterMediaSrc {
  const c = CHAPTERS.find((x) => x.n === n) ?? CHAPTERS[0];
  const at = (w: number, ext: string) => `${base}city2/ch${c.n}-${w}.${ext}`;
  const set = (ext: string) => WIDTHS.map((w) => `${at(w, ext)} ${w}w`).join(", ");
  const top = WIDTHS[WIDTHS.length - 1];
  return {
    avif: at(top, "avif"),
    webp: at(top, "webp"),
    avifSet: set("avif"),
    webpSet: set("webp"),
    focus: c.focus,
    ...(c.video ? { mp4: `${base}city2/ch${c.n}.mp4`, webm: `${base}city2/ch${c.n}.webm` } : {}),
  };
}

/** Moving pictures only on a capable, willing device; everything else gets the stills. */
export function mediaMode(i: { phone: boolean; reduced: boolean; gl: boolean; saveData: boolean; paused: boolean }): "video" | "still" {
  return i.gl && !i.phone && !i.reduced && !i.saveData && !i.paused ? "video" : "still";
}

/** Only the current chapter and its neighbours are ever requested (chapters are 1-based). */
export const shouldLoad = (n: number, current: number) => Math.abs(n - current) <= 1;

/**
 * Whether the site draws the photographic chapter pictures. Off: the owner
 * chose the all-3D city, and the pictures were removed from public/.
 */
export const hasCity2 = () => false;

/** Any chapter has a moving loop (the pause-motion button is pointless otherwise). */
export const hasVideo = () => CHAPTERS.some((c) => c.video);
