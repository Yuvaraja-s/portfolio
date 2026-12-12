/**
 * Which chapter picture is on screen. A new chapter's picture is "pending"
 * until it has decoded; the outgoing picture stays until then, so a jump
 * across chapters never shows an empty frame. Failed pictures are recorded
 * and skipped; the video layer can only add to the still, never remove it.
 */
export type MediaState = { shown: number | null; pending: number | null; failed: number[]; video: "off" | "loading" | "playing" };

export type MediaEvent =
  | { type: "want"; n: number }
  | { type: "decoded"; n: number }
  | { type: "error"; n: number }
  | { type: "videoPlaying" }
  | { type: "videoRefused" }
  | { type: "videoOff" };

export const initialMedia: MediaState = { shown: null, pending: null, failed: [], video: "off" };

export function mediaReducer(s: MediaState, e: MediaEvent): MediaState {
  switch (e.type) {
    case "want":
      if (e.n === s.shown) return s.pending === null ? s : { ...s, pending: null };
      return s.pending === e.n ? s : { ...s, pending: e.n, video: "off" };
    case "decoded":
      return e.n === s.pending ? { ...s, shown: e.n, pending: null } : s;
    case "error":
      return {
        ...s,
        pending: s.pending === e.n ? null : s.pending,
        failed: s.failed.includes(e.n) ? s.failed : [...s.failed, e.n],
      };
    case "videoPlaying":
      return { ...s, video: "playing" };
    case "videoRefused":
    case "videoOff":
      return s.video === "off" ? s : { ...s, video: "off" };
  }
}
