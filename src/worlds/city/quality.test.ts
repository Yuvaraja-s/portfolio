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
});
