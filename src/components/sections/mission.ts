import { certifications, experience, profile, type Service } from "../../data/resume";
import type { ReceiptLine } from "../lab/ReceiptPrinter/receipt";
import type { Sheet } from "../lab/CrumpleReveal/CrumpleReveal";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const two = (n: number) => String(n).padStart(2, "0");
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Chapter 05's mission log, from the résumé alone: each role as "role · company", its blurb, then period and location. */
export function missionLog(): Service[] {
  return experience.map((r) => ({ key: slug(`${r.company} ${r.period}`), title: `${r.role} · ${r.company}`, copy: r.blurb, tags: [r.period, r.location] }));
}

/** A role's receipt: who and where, when it printed, the period and location, and whether the role runs to the present. */
export function missionReceipt(entry: Service, at: Date): ReceiptLine[] {
  const [period, location] = entry.tags;
  return [
    { label: entry.title.toUpperCase() },
    { label: `${two(at.getDate())} ${MONTHS[at.getMonth()]} ${at.getFullYear()} ${two(at.getHours())}:${two(at.getMinutes())}` },
    { label: "Period", value: period },
    { label: "Location", value: location },
    { label: "Status", value: missionStatus(entry) },
  ];
}

/** "Active" while the period runs to the present, otherwise "Complete". */
export const missionStatus = (entry: Service) => (/Present$/.test(entry.tags[0] ?? "") ? "Active" : "Complete");

const WIDTH = 1.6;
const sized = (px: [number, number] | undefined): [number, number] => [WIDTH, px ? (WIDTH * px[1]) / px[0] : WIDTH * 0.75];

/** The certificates that have an image, captioned "title · issuer · year", then the profile photo: the sheets the desk crumples. */
export function certSheets(): Sheet[] {
  return [
    ...certifications.filter((c) => c.certUrl).map((c) => ({ src: c.certUrl!, caption: `${c.title} · ${c.issuer} · ${c.year}`, size: sized(c.certPx) })),
    { src: profile.photoUrl, caption: profile.name, size: sized(profile.photoPx) },
  ];
}
