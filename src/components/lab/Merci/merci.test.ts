import { describe, expect, it } from "vitest";
import { splitForAnimation, styleFor, THANKS } from "./merci";

describe("splitForAnimation", () => {
  it("splits Latin and Tamil into grapheme clusters", () => {
    expect(splitForAnimation("Merci", "fr")).toEqual(["M", "e", "r", "c", "i"]);
    expect(splitForAnimation("நன்றி", "ta")).toEqual(["ந", "ன்", "றி"]);
  });

  it("keeps an emoji flag whole", () => {
    expect(splitForAnimation("🇮🇳ok", "en")).toEqual(["🇮🇳", "o", "k"]);
  });

  it("keeps scripts that join across letters in one piece", () => {
    expect(splitForAnimation("شكرًا", "ar")).toEqual(["شكرًا"]);
    expect(splitForAnimation("धन्यवाद", "hi")).toEqual(["धन्यवाद"]);
  });
});

describe("THANKS and styleFor", () => {
  it("has ten languages", () => {
    expect(THANKS).toHaveLength(10);
  });

  it("cycles through six entrance styles", () => {
    expect(styleFor(0)).toBe("blur");
    expect(styleFor(5)).toBe("scramble");
    expect(styleFor(6)).toBe("blur");
  });
});
