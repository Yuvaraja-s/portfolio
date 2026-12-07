import { useSyncExternalStore } from "react";

/** Tiny hash router for the one extra page: "#/making-of". */
const MAKING_OF = "#/making-of";
const subscribe = (l: () => void) => {
  window.addEventListener("hashchange", l);
  return () => window.removeEventListener("hashchange", l);
};
const get = () => window.location.hash === MAKING_OF;

export const useMakingOfOpen = () => useSyncExternalStore(subscribe, get, () => false);

/** Use these rather than <a href="#/making-of">: Lenis treats hash links as scroll targets. */
export function openMakingOf() {
  window.location.hash = MAKING_OF;
}
export function closeMakingOf() {
  if (!get()) return;
  const y = window.scrollY;
  history.pushState(null, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  window.scrollTo(0, y);
}
