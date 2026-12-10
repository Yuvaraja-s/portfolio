import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { labHref, openLab } from "../../lib/labRoute";
import type { LabEntry } from "./registry";
import { useInView } from "./shared/useActive";

const DEVICES = [
  { key: "desktop", label: "Desktop", width: 0 },
  { key: "tablet", label: "Tablet", width: 768 },
  { key: "phone", label: "Phone", width: 390 },
] as const;
type Device = (typeof DEVICES)[number]["key"];

/** One component on the lab page: its name, a live preview and device frames. */
export default function LabTile({ entry, reduced }: { entry: LabEntry; reduced: boolean }) {
  const [device, setDevice] = useState<Device>("desktop");
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, "400px");
  const [boxWidth, setBoxWidth] = useState(0);
  const Component = useMemo(() => lazy(entry.load), [entry]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const frameWidth = DEVICES.find((d) => d.key === device)!.width;
  const scale = frameWidth && boxWidth ? Math.min(1, boxWidth / frameWidth) : 1;
  const src = `${window.location.origin}${window.location.pathname}${labHref(entry.id, { reduced, frame: true })}`;

  return (
    <article id={`lab-${entry.id}`} className="border-t border-ink-700 py-10" data-lab-tile={entry.id}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-paper sm:text-3xl">{entry.name}</h2>
          <p className="mt-1 max-w-xl text-sm text-mist">{entry.summary}</p>
        </div>
        <div className="flex items-center gap-2">
          <div role="group" aria-label={`${entry.name}: preview size`} className="flex rounded-full border border-ink-600 p-1">
            {DEVICES.map((d) => (
              <button
                key={d.key}
                type="button"
                aria-pressed={device === d.key}
                onClick={() => setDevice(d.key)}
                className={`hit min-h-[36px] rounded-full px-3 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                  device === d.key ? "bg-web-platinum text-ink-950" : "text-mist hover:text-paper"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => openLab(entry.id)}
            className="min-h-[44px] rounded-full border border-ink-600 px-4 font-mono text-[11px] uppercase tracking-wider text-mist transition-colors hover:border-web-platinum hover:text-paper"
          >
            Open alone
          </button>
        </div>
      </header>

      <div ref={box} className="relative overflow-hidden rounded-2xl border border-ink-700 bg-ink-950" style={{ height: entry.height }}>
        {device === "desktop" ? (
          near && (
            <Suspense fallback={null}>
              <Component />
            </Suspense>
          )
        ) : (
          <div className="flex h-full justify-center">
            <iframe
              key={`${device}-${reduced}`}
              title={`${entry.name}, ${device} preview`}
              src={src}
              loading="lazy"
              className="shrink-0 border-x border-ink-700 bg-ink-950"
              style={{ width: frameWidth, height: entry.height / scale, transform: `scale(${scale})`, transformOrigin: "top center" }}
            />
          </div>
        )}
      </div>
    </article>
  );
}
