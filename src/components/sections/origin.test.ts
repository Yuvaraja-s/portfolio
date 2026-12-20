import { describe, expect, it } from "vitest";
import { education, experience } from "../../data/resume";
import { journeyRoute, journeySteps } from "./origin";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Apr 2022 — Feb 2023" → months since year 0 at the start. */
const start = (period: string) => {
  const [m, y] = period.split(" — ")[0].split(" ");
  return Number(y) * 12 + MONTHS.indexOf(m);
};
const oldestFirst = [...experience].sort((a, b) => start(a.period) - start(b.period));

describe("journeySteps", () => {
  it("starts with the degree, then one step per role, oldest first, each a role over 'company · period'", () => {
    const steps = journeySteps();
    expect(steps[0]).toEqual({ title: education.degree, detail: `Vickram College of Engineering, Anna University · ${education.period}` });
    expect(steps.slice(1)).toEqual(oldestFirst.map((r) => ({ title: r.role, detail: `${r.company} · ${r.period}` })));
  });

  it("uses only the résumé's own words", () => {
    const words = [education.degree, `${education.school}, ${education.university}`, education.period, ...experience.flatMap((r) => [r.role, r.company, r.period])];
    for (const st of journeySteps()) {
      expect(words).toContain(st.title);
      for (const part of st.detail.split(" · ")) expect(words).toContain(part);
    }
  });
});

describe("journeyRoute", () => {
  it("runs from the school to the latest company, a station per step, evenly spaced from 0 to 1", () => {
    const r = journeyRoute();
    expect(r.stations.map((st) => st.name)).toEqual([education.school, ...oldestFirst.map((e) => e.company)]);
    const at = r.stations.map((st) => st.at);
    expect(at[0]).toBe(0);
    expect(at[at.length - 1]).toBe(1);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeCloseTo(1 / (at.length - 1), 9);
  });

  it("keeps its scenery between the stations, never on one", () => {
    const r = journeyRoute();
    for (const sg of r.segments) for (const st of r.stations) expect(st.at < sg.from || st.at > sg.to).toBe(true);
  });
});
