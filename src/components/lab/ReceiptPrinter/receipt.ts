import type { Service } from "../../../data/resume";

export type ReceiptLine = { label: string; value?: string };

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const two = (n: number) => String(n).padStart(2, "0");

/** A receipt for one service: its title, when it printed, each tag as an included line, and a quote (never a price). */
export function buildReceipt(service: Service, at: Date): ReceiptLine[] {
  const stamp = `${two(at.getDate())} ${MONTHS[at.getMonth()]} ${at.getFullYear()} ${two(at.getHours())}:${two(at.getMinutes())}`;
  return [
    { label: service.title.toUpperCase() },
    { label: stamp },
    ...service.tags.map((t) => ({ label: t, value: "INCL." })),
    { label: "TOTAL", value: "Quote on request" },
  ];
}

type RGB = [number, number, number];
/** Sky colours (top, bottom) at fixed hours: ruby dawn, platinum day, ruby dusk, ink night. */
const STOPS: { hour: number; top: RGB; bottom: RGB }[] = [
  { hour: 7, top: [24, 26, 38], bottom: [92, 38, 50] },
  { hour: 11, top: [38, 52, 72], bottom: [128, 140, 156] },
  { hour: 15, top: [44, 58, 80], bottom: [150, 158, 170] },
  { hour: 18, top: [34, 26, 42], bottom: [122, 16, 35] },
  { hour: 21, top: [7, 8, 11], bottom: [20, 24, 36] },
];

const mix = (a: RGB, b: RGB, t: number): string => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(", ")})`;

/** The sky behind service i of count: spread from 07:00 to 21:00, colours blended between the nearest stops. */
export function skyFor(i: number, count: number): { hour: number; top: string; bottom: string } {
  const hour = 7 + i * (14 / Math.max(1, count - 1));
  let k = 0;
  while (k < STOPS.length - 2 && hour > STOPS[k + 1].hour) k++;
  const a = STOPS[k], b = STOPS[k + 1];
  const t = Math.min(1, Math.max(0, (hour - a.hour) / (b.hour - a.hour)));
  return { hour, top: mix(a.top, b.top, t), bottom: mix(a.bottom, b.bottom, t) };
}
