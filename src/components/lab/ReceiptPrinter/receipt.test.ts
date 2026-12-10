import { describe, expect, it } from "vitest";
import { services } from "../demo";
import { buildReceipt, skyFor } from "./receipt";

describe("buildReceipt", () => {
  const r = buildReceipt(services[0], new Date(2026, 11, 10, 14, 5));
  it("heads the receipt with the service title and the time", () => {
    expect(r[0].label).toBe("FULL-STACK PRODUCTS");
    expect(r[1].label).toBe("10 DEC 2026 14:05");
  });
  it("lists every tag as included and ends on a quote, never a price", () => {
    expect(r.filter((l) => l.value === "INCL.").map((l) => l.label)).toEqual(services[0].tags);
    expect(r.at(-1)).toEqual({ label: "TOTAL", value: "Quote on request" });
  });
  it("pads single-digit days and minutes", () => {
    expect(buildReceipt(services[0], new Date(2026, 0, 3, 9, 7))[1].label).toBe("03 JAN 2026 09:07");
  });
});

describe("skyFor", () => {
  it("spreads the services across the day, 07:00 to 21:00", () => {
    expect(skyFor(0, 6).hour).toBe(7);
    expect(skyFor(5, 6).hour).toBe(21);
    expect(skyFor(1, 6).hour).toBeCloseTo(9.8, 5);
  });
  it("gives CSS colours that change across the day", () => {
    const a = skyFor(0, 6), b = skyFor(3, 6);
    expect(a.top).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
    expect(a.bottom).not.toBe(b.bottom);
  });
});
