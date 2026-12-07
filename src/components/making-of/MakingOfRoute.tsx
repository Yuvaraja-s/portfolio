import { lazy, Suspense } from "react";
import { AnimatePresence } from "framer-motion";
import { closeMakingOf, useMakingOfOpen } from "../../lib/route";

const MakingOf = lazy(() => import("./MakingOf"));

/** Mounts the making-of page while the URL hash asks for it. */
export default function MakingOfRoute() {
  const open = useMakingOfOpen();
  return (
    <Suspense fallback={null}>
      <AnimatePresence>{open && <MakingOf key="making-of" onClose={closeMakingOf} />}</AnimatePresence>
    </Suspense>
  );
}
