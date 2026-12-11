import { describe, expect, it } from "vitest";
import { INTRO_BEATS, INTRO_SPAN } from "../../worlds/city/choreography";
import { COPY_BEATS, beatsReached, nextCue } from "./awakening";

describe("chapter 01 copy beats", () => {
  it("brings each line in on the intro's own beats", () => {
    expect(COPY_BEATS.name).toBeCloseTo(INTRO_BEATS.land / INTRO_SPAN, 6); // the name forms as the hero lands
    expect(COPY_BEATS.role).toBeCloseTo(INTRO_BEATS.idle / INTRO_SPAN, 6); // the role as they rise
    expect(COPY_BEATS.line).toBeCloseTo(INTRO_BEATS.orbit / INTRO_SPAN, 6); // the line as the camera starts round
  });

  it("orders the beats title → name → role → line → cta, all inside the intro", () => {
    const order = [COPY_BEATS.title, COPY_BEATS.name, COPY_BEATS.role, COPY_BEATS.line, COPY_BEATS.cta];
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
    expect(order[0]).toBeGreaterThan(0);
    expect(order[order.length - 1]).toBeLessThan(1);
  });

  it("counts the beats reached at an intro progress", () => {
    expect(beatsReached(0)).toBe(0);
    expect(beatsReached(COPY_BEATS.title)).toBe(1);
    expect(beatsReached((COPY_BEATS.name + COPY_BEATS.role) / 2)).toBe(2);
    expect(beatsReached(1)).toBe(5);
  });

  it("treats a jump away mid-intro as a skip, even when the intro snaps to its end in the same frame", () => {
    // The camera sets the intro to 1 the frame the station leaves the top, so progress alone looks like a natural finish.
    expect(nextCue({ reached: 1, instant: false }, 1, 0.5)).toEqual({ reached: 5, instant: true });
  });

  it("keeps the entrances for a reader who stays at the top, and once all in, scrolling changes nothing", () => {
    expect(nextCue({ reached: 1, instant: false }, COPY_BEATS.name, 0)).toEqual({ reached: 2, instant: false });
    expect(nextCue({ reached: 5, instant: false }, 1, 3)).toEqual({ reached: 5, instant: false });
  });

  it("gives a reader who arrives mid-page everything at once", () => {
    expect(nextCue({ reached: 0, instant: false }, 0, 4)).toEqual({ reached: 5, instant: true });
  });
});
