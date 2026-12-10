import { useEffect, useState, type RefObject } from "react";

/** True while the element is within rootMargin of the viewport. */
export function useInView(ref: RefObject<Element>, rootMargin = "0px"): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}

/**
 * True while the element is on screen (within rootMargin) and the tab is
 * visible. Every lab animation loop runs only while this is true.
 */
export function useActive(ref: RefObject<Element>, rootMargin = "0px"): boolean {
  const inView = useInView(ref, rootMargin);
  const [visible, setVisible] = useState(() => typeof document === "undefined" || document.visibilityState === "visible");

  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return inView && visible;
}
