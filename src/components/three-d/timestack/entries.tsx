import { certifications, education, experience } from "../../../data/resume";

export type TimeEntry = {
  key: string;
  year: number;
  month: number;
  date: string;
  title: string;
  place: string;
  period: string;
  note: string;
  image?: string;
  details?: string[];
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Sep 2023 — Present" → its start, 2023 and 9. */
function start(period: string): { year: number; month: number } {
  const m = period.match(/([A-Za-z]{3})\w*\s+(\d{4})/);
  if (m) return { year: Number(m[2]), month: MONTHS.indexOf(m[1].slice(0, 3)) + 1 };
  const y = period.match(/\d{4}/);
  return { year: y ? Number(y[0]) : 0, month: 0 };
}

/** Jobs, certificates and the degree, newest start first (a job before a certificate in the same year). */
export function timeEntries(): TimeEntry[] {
  const jobs = experience.map((j, i) => {
    const s = start(j.period);
    return { key: `job-${i}`, ...s, date: `${MONTHS[s.month - 1]} ${s.year}`, title: j.role, place: j.company, period: j.period, note: j.blurb, details: j.bullets, kind: 0 };
  });
  const certs = certifications.map((c, i) => ({
    key: `cert-${i}`,
    year: Number(c.year),
    month: 0,
    date: c.year,
    title: c.title,
    place: c.issuer,
    period: c.year,
    note: c.note,
    image: c.certUrl,
    kind: 1,
  }));
  const ed = start(education.period);
  const degree = { key: "degree", year: ed.year, month: 0, date: String(ed.year), title: education.degree, place: `${education.school}, ${education.university}`, period: education.period, note: education.note, kind: 2 };
  return [...jobs, ...certs, degree]
    .sort((a, b) => b.year - a.year || b.month - a.month || a.kind - b.kind)
    .map(({ kind: _kind, ...e }) => e);
}

export type Pose = { z: number; y: number; scale: number; opacity: number; blur: number };

/** Where a card sits `depth` places behind the front (negative: already passed, toward the viewer). */
export function stackPose(depth: number): Pose {
  const d = depth;
  if (d >= 0) return { z: -120 * d + 0, y: -26 * d + 0, scale: 1 - 0.04 * d, opacity: Math.max(0, 1 - 0.18 * d), blur: 1.6 * d };
  return { z: -220 * d, y: 0, scale: 1 - 0.3 * d, opacity: Math.max(0, 1 + 1.5 * d), blur: -6 * d };
}

export function progressAt(local: number, count: number): number {
  return Math.min(1, Math.max(0, local)) * (count - 1);
}

/** The rail's position for a year: 0 at the top (`to`), 1 at the bottom (`from`). */
export function railAt(year: number, from = 2016, to = 2026): number {
  return (to - year) / (to - from);
}

/** Every entry as a plain dated list. */
export function TimeStackStill() {
  return (
    <ol className="time-still">
      {timeEntries().map((e) => (
        <li key={e.key}>
          <span className="t-hud">{e.date}</span>
          <h3>{e.title}</h3>
          <p className="time-still-meta">
            <b>{e.place}</b> · {e.period}
          </p>
          <p>{e.note}</p>
          {e.details && (
            <details>
              <summary>What I did there</summary>
              <ul>
                {e.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </details>
          )}
        </li>
      ))}
    </ol>
  );
}
