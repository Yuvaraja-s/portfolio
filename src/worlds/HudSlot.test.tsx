import { describe, expect, it } from "vitest";
import { SlotBoundary } from "../components/lab/shared/LabSlot";
import HudSlot from "./HudSlot";

describe("HudSlot", () => {
  it("holds the HUD in an error boundary that falls back to nothing, so a failed HUD download leaves the page up", () => {
    const el = HudSlot({ children: "hud" });
    expect(el.type).toBe(SlotBoundary);
    expect(el.props.fallback).toBeNull();
  });
});
