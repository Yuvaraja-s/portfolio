import { describe, expect, it } from "vitest";
import { cityQuality } from "./quality";

describe("cityQuality", () => {
  it("draws phones at the low tier", () => {
    expect(cityQuality({ phone: true, cores: 8, dpr: 3 })).toMatchObject({ tier: "low", rain: 3000, towers: 300, dof: false, dpr: [1, 1.5] });
  });

  it("gives a strong desktop the high tier with bloom and depth of field", () => {
    expect(cityQuality({ phone: false, cores: 8, dpr: 2 })).toMatchObject({ tier: "high", rain: 16000, towers: 900, bloom: true, dof: true });
  });

  it("gives a modest laptop the mid tier", () => {
    expect(cityQuality({ phone: false, cores: 4, dpr: 1 })).toMatchObject({ tier: "mid", rain: 8000, towers: 600, dof: false });
  });

  it("gives a weak desktop (2 cores) the low tier", () => {
    expect(cityQuality({ phone: false, cores: 2, dpr: 1 }).tier).toBe("low");
  });

  it("never draws above 2x pixels on any tier", () => {
    for (const i of [{ phone: true, cores: 8, dpr: 3 }, { phone: false, cores: 2, dpr: 1 }, { phone: false, cores: 4, dpr: 2 }, { phone: false, cores: 16, dpr: 3 }]) {
      expect(cityQuality(i).dpr[1]).toBeLessThanOrEqual(2);
    }
  });
});
