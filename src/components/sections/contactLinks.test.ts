import { describe, expect, it } from "vitest";
import { profile } from "../../data/resume";
import { contactLinks } from "./contactLinks";

describe("contactLinks", () => {
  it("gives email, GitHub, LinkedIn and the résumé from the profile, in that order", () => {
    expect(contactLinks()).toEqual([
      { label: "Email", href: `mailto:${profile.email}` },
      { label: "GitHub", href: profile.github },
      { label: "LinkedIn", href: profile.linkedin },
      { label: "Download résumé", href: profile.resumeUrl },
    ]);
  });
});
