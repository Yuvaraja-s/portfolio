import { education, experience } from "../../data/resume";
import type { Route } from "../lab/NightWindow/journey";

export type JourneyStep = { title: string; detail: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** When a period such as "Apr 2022 — Feb 2023" starts, in months, for ordering. */
const startOf = (period: string) => {
  const [m, y] = period.split(" — ")[0].split(" ");
  return Number(y) * 12 + Math.max(0, MONTHS.indexOf(m));
};
const oldestFirst = () => [...experience].sort((a, b) => startOf(a.period) - startOf(b.period));

/** Chapter 02's journey, from the résumé alone: the degree, then each role, oldest first. */
export function journeySteps(): JourneyStep[] {
  return [
    { title: education.degree, detail: `${education.school}, ${education.university} · ${education.period}` },
    ...oldestFirst().map((r) => ({ title: r.role, detail: `${r.company} · ${r.period}` })),
  ];
}

/**
 * The same journey as a train run for the Night Window ticket: a station per
 * step (the school, then each company), evenly spaced; a bridge and a tunnel
 * between stations for scenery.
 */
export function journeyRoute(): Route {
  const names = [education.school, ...oldestFirst().map((r) => r.company)];
  const gap = 1 / (names.length - 1);
  return {
    stations: names.map((name, i) => ({ name, at: i * gap })),
    segments: [
      { from: gap * 0.3, to: gap * 0.42, kind: "river" },
      { from: 1 - gap * 0.45, to: 1 - gap * 0.33, kind: "tunnel" },
    ],
  };
}
