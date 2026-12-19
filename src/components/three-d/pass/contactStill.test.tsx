import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ContactStill } from "./ContactStill";
import { profile } from "../../../data/resume";
import { contactLinks } from "../../sections/contactLinks";

describe("ContactStill", () => {
  const html = renderToStaticMarkup(<ContactStill />);
  it("shows the pass front", () => {
    expect(html).toContain(profile.name);
    expect(html).toContain(profile.title);
  });
  it("carries every contact link", () => {
    for (const l of contactLinks()) expect(html).toContain(`href="${l.href}"`);
  });
});
