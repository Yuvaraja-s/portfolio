import { describe, expect, it } from "vitest";
import { certifications, experience, profile } from "../../data/resume";
import { certSheets, missionLog, missionReceipt } from "./mission";

describe("missionLog", () => {
  it("is one entry per role, in the résumé's order: 'role · company', the blurb, then period and location", () => {
    expect(missionLog().map(({ title, copy, tags }) => ({ title, copy, tags }))).toEqual(
      experience.map((r) => ({ title: `${r.role} · ${r.company}`, copy: r.blurb, tags: [r.period, r.location] })),
    );
  });

  it("carries nothing else, under keys that are unique", () => {
    const log = missionLog();
    for (const e of log) expect(Object.keys(e).sort()).toEqual(["copy", "key", "tags", "title"]);
    expect(new Set(log.map((e) => e.key)).size).toBe(log.length);
  });
});

describe("missionReceipt", () => {
  const at = new Date(2026, 11, 11, 9, 5);

  it("prints the role and company, when it printed, the period and location, and the status from the period", () => {
    const [current, past] = missionLog();
    expect(missionReceipt(current, at)).toEqual([
      { label: current.title.toUpperCase() },
      { label: "11 DEC 2026 09:05" },
      { label: "Period", value: current.tags[0] },
      { label: "Location", value: current.tags[1] },
      { label: "Status", value: "Active" },
    ]);
    expect(missionReceipt(past, at).at(-1)).toEqual({ label: "Status", value: "Complete" });
  });

  it("calls a role active only while its period runs to the present", () => {
    for (const e of missionLog()) expect(missionReceipt(e, at).at(-1)?.value).toBe(/Present$/.test(e.tags[0]) ? "Active" : "Complete");
  });
});

describe("certSheets", () => {
  it("is a sheet per certificate that has an image, captioned 'title · issuer · year', then the profile photo", () => {
    const withImage = certifications.filter((c) => c.certUrl);
    const sheets = certSheets();
    expect(sheets.map(({ src, caption }) => ({ src, caption }))).toEqual([
      ...withImage.map((c) => ({ src: c.certUrl, caption: `${c.title} · ${c.issuer} · ${c.year}` })),
      { src: profile.photoUrl, caption: profile.name },
    ]);
  });

  it("sizes each sheet 1.6 wide at its image's own aspect", () => {
    const px = [...certifications.filter((c) => c.certUrl).map((c) => c.certPx!), profile.photoPx];
    certSheets().forEach((sh, i) => {
      expect(sh.size[0]).toBe(1.6);
      expect(sh.size[1]).toBeCloseTo((1.6 * px[i][1]) / px[i][0], 6);
    });
  });
});
