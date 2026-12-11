import { Suspense, type ReactNode } from "react";
import { SlotBoundary } from "../components/lab/shared/LabSlot";

/** The HUD, loaded on demand: if its download fails the page carries on without it. */
export default function HudSlot({ children }: { children: ReactNode }) {
  return (
    <SlotBoundary fallback={null}>
      <Suspense fallback={null}>{children}</Suspense>
    </SlotBoundary>
  );
}
