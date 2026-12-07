import { useEffect, useRef } from "react";
import { Plane } from "lucide-react";
import { readStation } from "../../lib/world";
import { useTour } from "../../lib/tour";
import { useEntered } from "../../lib/intro";
import { stations, type City } from "../three/world/stations";

/** Great-circle distance in km. */
function km(a: City, b: City) {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const clocks = new Map<string, Intl.DateTimeFormat>();
function localTime(tz: string) {
  let f = clocks.get(tz);
  if (!f) clocks.set(tz, (f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz })));
  return f.format(new Date());
}

const fmt = new Intl.NumberFormat("en-US");

/**
 * The trip the page takes you on. Every section is a stop in a different
 * city; scrolling between two sections flies that leg. In flight this shows
 * the route, a plane moving along it and the distance covered. Parked on a
 * section, it shows the city and its local time.
 *
 * Reads layout only on scroll and writes text straight to the DOM, so it
 * never re-renders React while you scroll.
 */
export default function FlightReadout() {
  const tour = useTour();
  const entered = useEntered();
  const root = useRef<HTMLDivElement>(null);
  const from = useRef<HTMLSpanElement>(null);
  const to = useRef<HTMLSpanElement>(null);
  const plane = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    let last = "";
    const paint = () => {
      raf = 0;
      const el = root.current;
      if (!el) return;
      const s = readStation();
      const i0 = Math.floor(s);
      const i1 = Math.min(i0 + 1, stations.length - 1);
      const f = s - i0;
      const A = stations[i0].city;
      const B = stations[i1].city;
      const flying = f > 0.02 && f < 0.98 && A !== B;
      const here = f >= 0.98 ? B : A;

      // Mid-flight: the leg. Parked: the city you're in.
      const text = flying
        ? `${A.code}|${B.code}|${fmt.format(Math.round(km(A, B) * f))} of ${fmt.format(Math.round(km(A, B)))} km`
        : `${here.code}|${here.name}|Local time ${localTime(here.tz)}`;
      if (text !== last) {
        last = text;
        const [a, b, c] = text.split("|");
        if (from.current) from.current.textContent = a;
        if (to.current) to.current.textContent = b;
        if (line.current) line.current.textContent = c;
      }
      el.dataset.flying = flying ? "true" : "false";
      if (plane.current) plane.current.style.left = `${(flying ? f : 1) * 100}%`;
      if (track.current) track.current.style.transform = `scaleX(${flying ? f : 1})`;
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    // Keep the local time current while parked.
    const tick = window.setInterval(queue, 15000);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      window.clearInterval(tick);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (!entered || tour.active) return null;

  return (
    <div
      ref={root}
      data-flying="false"
      aria-hidden
      className="flight-readout pointer-events-none fixed left-4 top-[7.25rem] z-[80] sm:bottom-6 sm:left-6 sm:top-auto"
    >
      <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.14em] text-paper">
        <span ref={from} className="font-semibold text-web-champagne" />
        <span className="flight-route relative block h-px w-16 bg-white/20 sm:w-24">
          <span ref={track} className="absolute inset-0 origin-left bg-web-gold" />
          <span ref={plane} className="absolute top-1/2 -ml-[7px] -mt-[7px] text-web-gold">
            <Plane size={14} strokeWidth={2.2} />
          </span>
        </span>
        <span ref={to} className="flight-to font-semibold" />
      </div>
      <span ref={line} className="mt-1 block font-mono text-[10px] tracking-[0.12em] text-mist" />
    </div>
  );
}
