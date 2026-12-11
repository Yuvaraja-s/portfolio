import { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { tour, useTour } from "../../lib/tour";
import { useEntered } from "../../lib/intro";
import { SlotBoundary } from "../lab/shared/LabSlot";
import TourNudge from "./TourNudge";

const load = () => import("./TourOverlay");
// The tour's chrome, callouts and controls: fetched once the visitor is in, mounted when it arrives (or at once if a tour starts first).
const TourOverlay = lazy(load);

/**
 * The guided tour on the page: the invitation pill straight away, the rest
 * on demand so it stays out of the first download. If its code cannot be
 * fetched, a tour that was starting stands down instead of locking the page.
 */
export default function TourHost() {
  const t = useTour();
  const entered = useEntered();
  const [warm, setWarm] = useState(false);
  const [everStarted, setEverStarted] = useState(false);

  useEffect(() => {
    if (t.active) setEverStarted(true);
  }, [t.active]);

  useEffect(() => {
    if (!entered) return;
    let live = true;
    const go = () => void load().then(() => live && setWarm(true), () => undefined);
    const id = window.requestIdleCallback ? window.requestIdleCallback(go) : window.setTimeout(go, 1200);
    return () => {
      live = false;
      if (window.cancelIdleCallback && typeof id === "number") window.cancelIdleCallback(id);
    };
  }, [entered]);

  return (
    <>
      {(warm || t.active) && (
        <SlotBoundary fallback={null} onFail={() => tour.stop()}>
          <Suspense fallback={null}>
            <TourOverlay />
          </Suspense>
        </SlotBoundary>
      )}
      <AnimatePresence>{!t.active && !everStarted && <TourNudge />}</AnimatePresence>
    </>
  );
}
