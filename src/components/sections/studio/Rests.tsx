import { useEffect, useRef, type ReactNode } from "react";
import { restOpacity, restsFor, sectionLocal } from "./rests";
import "./studio.css";

/**
 * A pinned, full-screen stage inside its (tall) section: each item comes to
 * rest in turn, alternating sides, while the chapter's film plays behind.
 * With reduced motion the items simply stack.
 */
export default function Rests({ items, keys }: { items: ReactNode[]; keys: string[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const rests = restsFor(items.length);
  useEffect(() => {
    const el = stage.current;
    const section = el?.parentElement;
    if (!el || !section || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const kids = Array.from(el.children) as HTMLElement[];
    let raf = 0;
    const draw = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const local = sectionLocal(r.top, r.height, window.innerHeight);
      kids.forEach((k, i) => {
        const o = restOpacity(local, i, kids.length);
        k.style.opacity = String(o);
        k.style.transform = `translate3d(0, ${(1 - o) * 24}px, 0)`;
        k.style.visibility = o > 0.02 ? "visible" : "hidden";
      });
    };
    const queue = () => void (raf ||= requestAnimationFrame(draw));
    draw();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [rests]);
  return (
    <div ref={stage} className="studio-rests-stage">
      {items.map((node, i) => (
        <div key={keys[i]} className="studio-rest" data-side={rests[i].side}>
          {node}
        </div>
      ))}
    </div>
  );
}
