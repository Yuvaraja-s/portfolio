import { useEffect, useRef } from "react";

/** Warm window lights of the hill stations, as [x, y, delay in s]. */
const LIGHTS: [number, number, number][] = [
  // On the left mid ridge
  [292, 252, 0.2], [300, 240, 1.4], [310, 246, 2.6], [318, 238, 0.8], [326, 250, 3.1],
  // Around the centre peak
  [790, 236, 1.9], [800, 231, 0.4], [812, 240, 2.2], [805, 248, 3.4], [820, 246, 1.1],
  // On the right mid ridge
  [1040, 240, 2.8], [1052, 236, 0.6], [1062, 244, 1.7], [1048, 250, 3.6], [1070, 252, 2.4],
  // A village on the near hills
  [250, 340, 1.3], [262, 345, 2.9], [276, 339, 0.5], [1180, 342, 2.1], [1192, 347, 3.3],
];

/**
 * A midnight mountain range along the bottom of the screen, with hill-station
 * lights on the slopes and a signal beacon on the high peaks. Sits over the 3D
 * world and under the scrim; the ridges drift apart a little as you scroll.
 */
export default function Mountains({ still = false }: { still?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (still) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, window.scrollY / (window.innerHeight * 1.2));
      ref.current?.style.setProperty("--mp", String(p));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [still]);

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[22vh] sm:h-[30vh]"
      style={{ ["--mp" as string]: 0 }}
      aria-hidden
    >
      <svg className="h-full w-full" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="mt-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#13285e" />
            <stop offset="1" stopColor="#0a1638" />
          </linearGradient>
          <linearGradient id="mt-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0c1a45" />
            <stop offset="1" stopColor="#071030" />
          </linearGradient>
          <linearGradient id="mt-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#060e28" />
            <stop offset="1" stopColor="#030817" />
          </linearGradient>
        </defs>

        {/* Far range with snow caps and the high stations' beacons */}
        <g className="mt-layer" style={{ transform: "translateY(calc(var(--mp) * 10px))" }}>
          <path
            fill="url(#mt-far)"
            d="M0 400 L0 250 L90 210 L170 235 L260 150 L330 190 L420 120 L500 175 L590 140 L680 200 L760 110 L850 165 L940 130 L1030 190 L1120 100 L1210 160 L1300 135 L1380 180 L1440 160 L1440 400 Z"
          />
          <g fill="#cfe9ff" opacity="0.22">
            <path d="M404 132 L420 120 L438 133 L428 131 L420 137 L412 131 Z" />
            <path d="M744 125 L760 110 L779 127 L768 124 L760 131 L752 124 Z" />
            <path d="M1103 115 L1120 100 L1139 113 L1129 112 L1120 119 L1111 113 Z" />
          </g>
          <g stroke="#7f95c8" strokeWidth="1" opacity="0.5">
            <line x1="760" y1="110" x2="760" y2="96" />
            <line x1="1120" y1="100" x2="1120" y2="84" />
          </g>
          <circle className={still ? undefined : "mt-beacon"} cx="1120" cy="83" r="2.6" fill="#e4123a" />
          <circle className={still ? undefined : "mt-beacon"} cx="760" cy="95" r="2.2" fill="#4de3ff" style={{ animationDelay: "1.2s" }} />
        </g>

        {/* Mid ridge, where the hill stations sit */}
        <g style={{ transform: "translateY(calc(var(--mp) * 22px))" }}>
          <path
            fill="url(#mt-mid)"
            d="M0 400 L0 290 L120 240 L220 275 L330 215 L450 270 L560 230 L690 285 L800 220 L930 265 L1050 225 L1180 280 L1300 240 L1440 270 L1440 400 Z"
          />
        </g>

        {/* Near hills */}
        <g style={{ transform: "translateY(calc(var(--mp) * 36px))" }}>
          <path
            fill="url(#mt-near)"
            d="M0 400 L0 330 Q120 300 240 325 T480 315 T720 335 T960 310 T1200 330 T1440 315 L1440 400 Z"
          />
        </g>

        <g fill="#ffe3a8">
          {LIGHTS.map(([x, y, d], i) => (
            <circle
              key={i}
              className={still ? undefined : "mt-light"}
              cx={x}
              cy={y}
              r={1.6}
              opacity={0.85}
              style={{
                animationDelay: `${d}s`,
                transform: `translateY(calc(var(--mp) * ${y > 300 ? 36 : 22}px))`,
              }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
