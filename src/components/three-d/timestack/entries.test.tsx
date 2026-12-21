import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { certifications, experience } from "../../../data/resume";
import { TimeStackStill, progressAt, railAt, stackPose, timeEntries } from "./entries";
import TimeStack from "./TimeStack";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

describe("time stack entries", () => {
  const all = timeEntries();
  it("jobs only, newest first: the degree and certificates belong to Education", () => {
    expect(all).toHaveLength(experience.length);
    expect(all.map((e) => e.title)).not.toContain(certifications[0].title);
    expect(all[0].place).toBe("Thai Green Power Solutions");
    expect(all[all.length - 1].year).toBe(2022);
    for (let i = 1; i < all.length; i++) expect(all[i - 1].year * 12 + all[i - 1].month).toBeGreaterThanOrEqual(all[i].year * 12 + all[i].month);
  });
  it("job dates", () => {
    const thai = all.find((e) => e.place === "Thai Green Power Solutions")!;
    expect(thai).toMatchObject({ year: 2023, month: 9, date: "Sep 2023" });
  });
  it("pose", () => {
    expect(stackPose(0)).toMatchObject({ opacity: 1, blur: 0, z: 0 });
    expect(stackPose(-1).opacity).toBe(0);
    expect(stackPose(-1).z).toBeGreaterThan(0);
    for (let d = 1; d <= 5; d++) {
      expect(stackPose(d).opacity).toBeLessThanOrEqual(stackPose(d - 1).opacity);
      expect(stackPose(d).blur).toBeGreaterThanOrEqual(stackPose(d - 1).blur);
    }
  });
  it("progress and rail map their ends", () => {
    expect(progressAt(-0.2, 6)).toBe(0);
    expect(progressAt(1.4, 6)).toBe(5);
    expect(railAt(2026)).toBe(0);
    expect(railAt(2022)).toBe(1);
  });
  it("rail buttons", () => {
    const html = renderToStaticMarkup(<TimeStack />);
    expect(html.match(/<button/g)).toHaveLength(all.length);
    for (const e of all) expect(html).toContain(`>${esc(e.date)}<`);
  });
  it("still lists everything", () => {
    const html = renderToStaticMarkup(<TimeStackStill />);
    for (const e of all) {
      expect(html).toContain(esc(e.title));
      expect(html).toContain(esc(e.place));
    }
  });
});
