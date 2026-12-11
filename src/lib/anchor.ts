import { SECTION_IDS } from "./world";

type Box = { top: number; height: number };
export type Anchor = { index: number; frac: number };

/** The section at mid-screen and how far through it that point is. */
export function anchorAt(scrollY: number, vh: number, sections: Box[]): Anchor {
  const probe = scrollY + vh / 2;
  let index = 0;
  for (let i = 0; i < sections.length; i++) if (sections[i].top <= probe) index = i;
  const s = sections[index];
  return { index, frac: Math.min(1, Math.max(0, (probe - s.top) / Math.max(1, s.height))) };
}

/** The scroll that puts the anchor's point back at mid-screen. */
export function scrollFor(a: Anchor, vh: number, sections: Box[]): number {
  const s = sections[Math.min(a.index, sections.length - 1)];
  return Math.max(0, s.top + a.frac * s.height - vh / 2);
}

const boxes = (): Box[] =>
  SECTION_IDS.flatMap((id) => {
    const el = document.getElementById(id);
    if (!el) return [];
    const r = el.getBoundingClientRect();
    return [{ top: r.top + scrollY, height: r.height }];
  });

/**
 * Keeps the reader in place when the page's width changes (a phone rotating):
 * vh-sized sections change height, and browsers without scroll anchoring
 * would otherwise leave the same scrollY in a different chapter. Height-only
 * changes (a mobile URL bar) are left alone. Returns the unbind function.
 */
export function bindRotationAnchor(jump: (y: number) => void = (y) => scrollTo(0, y)): () => void {
  let anchor = anchorAt(scrollY, innerHeight, boxes());
  let width = innerWidth;
  let raf = 0;
  const onScroll = () => {
    if (innerWidth === width) anchor = anchorAt(scrollY, innerHeight, boxes());
  };
  const onResize = () => {
    if (innerWidth === width) return;
    cancelAnimationFrame(raf);
    // Once the new layout has settled.
    raf = requestAnimationFrame(() => {
      width = innerWidth;
      const y = scrollFor(anchor, innerHeight, boxes());
      if (Math.abs(y - scrollY) > 2) jump(y);
      anchor = anchorAt(scrollY, innerHeight, boxes());
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onResize);
  return () => {
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onResize);
    cancelAnimationFrame(raf);
  };
}
