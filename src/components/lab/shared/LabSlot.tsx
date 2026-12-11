import { Component, Suspense, useEffect, type ReactNode } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Holds a lazily loaded lab piece: its fallback while it loads, and for good if it fails. */
export class SlotBoundary extends Component<{ fallback: ReactNode; children: ReactNode; onFail?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Scroll triggers below were measured before the piece arrived: measure again once it is in. */
function Arrived() {
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, []);
  return null;
}

/**
 * A lab component on the homepage, loaded on demand so the first download
 * stays small. The fallback (plain copy where the piece carries content)
 * shows while it loads, and stays if the download fails.
 */
export default function LabSlot({ fallback = null, children }: { fallback?: ReactNode; children: ReactNode }) {
  return (
    <SlotBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        {children}
        <Arrived />
      </Suspense>
    </SlotBoundary>
  );
}
