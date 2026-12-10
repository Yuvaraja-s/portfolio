import { describe, expect, it } from "vitest";
import { walletLayout } from "./wallet";

const O = { strip: 56, sheet: 240 };

describe("walletLayout", () => {
  it("stacks every pass one header strip below the last when none is raised", () => {
    expect(walletLayout(4, null, O).map((c) => c.y)).toEqual([0, 56, 112, 168]);
    expect(walletLayout(4, null, O).map((c) => c.scale)).toEqual([1, 1, 1, 1]);
    expect(walletLayout(4, null, O).map((c) => c.z)).toEqual([0, 1, 2, 3]);
  });
  it("raises the active pass to the top and tucks the others below its sheet, smaller each time", () => {
    const l = walletLayout(4, 2, O);
    expect(l.map((c) => c.y)).toEqual([240, 248, 0, 256]);
    expect(l.map((c) => c.scale)).toEqual([0.96, 0.92, 1, 0.88]);
    expect(l[2].z).toBe(4);
    expect([l[0].z, l[1].z, l[3].z]).toEqual([3, 2, 1]);
  });
});
