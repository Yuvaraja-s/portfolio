import { RefObject, useEffect } from "react";
import { useMotionValue } from "framer-motion";

/** Top of `el` relative to `root` (or the document), from layout offsets: immune to CSS transforms. */
function offsetTopWithin(el: HTMLElement, root: HTMLElement | null) {
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return y;
}

/**
 * 0→1 while a tall "track" element scrolls past: 0 when its top reaches the
 * top of the viewport, 1 when its bottom reaches the bottom. Measured from
 * layout offsets, so the page's 3D section tilts (DepthScroll) don't skew it.
 */
export function useTrackProgress(track: RefObject<HTMLElement>, container?: RefObject<HTMLElement>) {
  const progress = useMotionValue(0);
  useEffect(() => {
    const root = container?.current ?? null;
    const target: HTMLElement | Window = root ?? window;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = track.current;
      if (!el) return;
      const top = offsetTopWithin(el, root);
      const scroll = root ? root.scrollTop : window.scrollY;
      const view = root ? root.clientHeight : window.innerHeight;
      const span = Math.max(1, el.offsetHeight - view);
      progress.set(Math.min(1, Math.max(0, (scroll - top) / span)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [track, container, progress]);
  return progress;
}
