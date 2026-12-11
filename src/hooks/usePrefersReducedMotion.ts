import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** The OS reduced-motion setting right now; false where there is no window. */
export function reducedMotionNow(win: { matchMedia?: (q: string) => { matches: boolean } } | undefined = typeof window === "undefined" ? undefined : window): boolean {
  return !!win?.matchMedia?.(QUERY).matches;
}

export function usePrefersReducedMotion(): boolean {
  // Read synchronously so the very first render already honours the setting.
  const [reduced, setReduced] = useState(() => reducedMotionNow());

  useEffect(() => {
    const query = window.matchMedia(QUERY);
    setReduced(query.matches);
    const listener = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);

  return reduced;
}
