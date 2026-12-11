import { describe, expect, it } from "vitest";
import { webTargets } from "./targets";

describe("webTargets: what a web can stick to in each set", () => {
  it("sticks to the city's towers, roofs and streets in the city", () => {
    expect(webTargets(0)).toEqual(["skyline", "rooftops", "streets"]);
  });
  it("sticks to the lab's walls, props and holo panels in the lab", () => {
    expect(webTargets(1)).toEqual(["lab"]);
  });
  it("has nothing to stick to in the multiverse", () => {
    expect(webTargets(2)).toEqual([]);
  });
});
