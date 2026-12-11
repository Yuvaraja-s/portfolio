import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LabSlot, { SlotBoundary } from "./LabSlot";

describe("LabSlot", () => {
  it("shows its fallback while the piece loads", () => {
    const Never = () => {
      throw new Promise(() => {});
    };
    const out = renderToStaticMarkup(
      <LabSlot fallback={<p>plain copy</p>}>
        <Never />
      </LabSlot>,
    );
    expect(out).toContain("plain copy");
  });

  it("falls back for good when the piece fails to load, instead of taking the page down", () => {
    expect(SlotBoundary.getDerivedStateFromError()).toEqual({ failed: true });
    const b = new SlotBoundary({ fallback: "plain copy", children: "the piece" });
    expect(b.render()).toBe("the piece");
    b.state = { failed: true };
    expect(b.render()).toBe("plain copy");
  });

  it("tells its owner when the piece fails, so a running feature can stand down", () => {
    let told = 0;
    const b = new SlotBoundary({ fallback: null, children: "the piece", onFail: () => told++ });
    b.componentDidCatch();
    expect(told).toBe(1);
  });
});
