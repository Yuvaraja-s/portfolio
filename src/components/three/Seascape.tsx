/**
 * The still version of the moonlit storm, for visitors who ask for reduced
 * motion: a black sea stack against the moon, with swell lines in front.
 */
export default function Seascape() {
  return (
    <svg
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[55vh] w-full"
      viewBox="0 0 1440 500"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c0a08" />
          <stop offset="0.25" stopColor="#000000" />
          <stop offset="1" stopColor="#060505" />
        </linearGradient>
      </defs>
      {/* The sea stacks */}
      <path fill="#0d0908" d="M520 300 L610 150 L640 165 L700 70 L850 210 L905 245 L960 205 L1000 260 L1045 250 L1110 300 Z" />
      <path fill="#1a1514" opacity="0.8" d="M700 70 L760 160 L735 230 L790 300 L850 210 Z" />
      <path fill="#0d0908" d="M150 300 L190 250 L215 262 L240 230 L290 300 Z" />
      {/* The sea, with the moon's path and swell lines */}
      <rect y="290" width="1440" height="210" fill="url(#sea)" />
      <path fill="#ffc700" opacity="0.14" d="M690 296 L740 296 L790 500 L640 500 Z" />
      <g fill="none" stroke="#f5f1e8" strokeWidth="1.2" opacity="0.28">
        <path d="M0 330 Q180 315 360 332 T720 328 T1080 334 T1440 326" />
        <path d="M0 370 Q200 350 400 372 T800 366 T1200 376 T1440 364" />
        <path d="M0 425 Q220 395 440 428 T880 418 T1320 432 T1440 420" />
      </g>
    </svg>
  );
}
