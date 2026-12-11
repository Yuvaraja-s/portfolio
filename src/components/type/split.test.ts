import { describe, expect, it } from "vitest";
import { splitText } from "./split";

describe("splitText", () => {
  it("splits a word into its characters", () => {
    expect(splitText("YUVARAJA", "chars")).toHaveLength(8);
  });

  it("splits a line into words", () => {
    expect(splitText("THE CITY NEVER", "words")).toEqual(["THE", "CITY", "NEVER"]);
  });

  it("keeps a grapheme together (emoji with a skin tone is one character)", () => {
    expect(splitText("👋🏽a", "chars")).toEqual(["👋🏽", "a"]);
  });

  it("ignores runs of spaces between and around words", () => {
    expect(splitText("  two   spaces ", "words")).toEqual(["two", "spaces"]);
  });
});
