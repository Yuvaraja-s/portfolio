import { describe, expect, it } from "vitest";
import { initialMedia, mediaReducer, type MediaState } from "./mediaReducer";

const at = (s: Partial<MediaState>): MediaState => ({ ...initialMedia, ...s });

describe("mediaReducer", () => {
  it("holds the outgoing picture while the next one decodes", () => {
    expect(mediaReducer(at({ shown: 1 }), { type: "want", n: 5 })).toMatchObject({ shown: 1, pending: 5 });
  });

  it("swaps in the picture once it has decoded", () => {
    expect(mediaReducer(at({ shown: 1, pending: 5 }), { type: "decoded", n: 5 })).toMatchObject({ shown: 5, pending: null });
  });

  it("ignores a stale decode from a chapter the reader has left", () => {
    const s = at({ shown: 1, pending: 5 });
    expect(mediaReducer(s, { type: "decoded", n: 2 })).toEqual(s);
  });

  it("records a failed picture, keeps what is shown, and still tries later chapters", () => {
    const s = mediaReducer(at({ shown: 1, pending: 5 }), { type: "error", n: 5 });
    expect(s).toMatchObject({ shown: 1, pending: null, failed: [5] });
    expect(mediaReducer(s, { type: "want", n: 6 })).toMatchObject({ pending: 6 });
  });

  it("leaves the still in place when the video is refused", () => {
    const s = mediaReducer(at({ shown: 3, video: "loading" }), { type: "videoRefused" });
    expect(s).toMatchObject({ shown: 3, video: "off" });
  });

  it("wanting the shown chapter clears any pending one", () => {
    expect(mediaReducer(at({ shown: 2, pending: 4 }), { type: "want", n: 2 })).toMatchObject({ shown: 2, pending: null });
  });
});
