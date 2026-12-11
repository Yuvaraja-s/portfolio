import { profile } from "../../data/resume";

export type ContactLink = { label: string; href: string };

/** The ways to reach the owner, all from the résumé: email, GitHub, LinkedIn, then the résumé itself. */
export function contactLinks(): ContactLink[] {
  return [
    { label: "Email", href: `mailto:${profile.email}` },
    { label: "GitHub", href: profile.github },
    { label: "LinkedIn", href: profile.linkedin },
    { label: "Download résumé", href: profile.resumeUrl },
  ];
}
