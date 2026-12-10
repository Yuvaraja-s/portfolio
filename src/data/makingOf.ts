const BASE = import.meta.env.BASE_URL;

/**
 * Real screenshots: the site built at evenly spaced commits of its own git
 * history, captured headless at 1280×720. The last frame is the current site.
 */
export const FRAMES = [
  { hash: "f4ab2f1", date: "14 Aug 2026", note: "First commit: a 3D web behind a classic hero" },
  { hash: "b82aaa3", date: "14 Aug 2026", note: "Reduced motion respected everywhere" },
  { hash: "cd5afe8", date: "05 Dec 2026", note: "The big rebuild: giant type and a guided tour" },
  { hash: "979071c", date: "06 Dec 2026", note: "A terminal boot loader, later replaced" },
  { hash: "2673942", date: "06 Dec 2026", note: "Fixing an iPhone Safari crash on tour start" },
  { hash: "491866f", date: "06 Dec 2026", note: "A moonlit sea with solid rocks" },
  { hash: "016599f", date: "06 Dec 2026", note: "Theme experiments: cyan light" },
  { hash: "da2e3da", date: "07 Dec 2026", note: "Boarding-pass loader; DEVELOPER behind the name" },
  { hash: "1ab791f", date: "06 Dec 2026", note: "Extruded card titles and floating shadows" },
  { hash: "385177d", date: "07 Dec 2026", note: "A warm palette, later dropped" },
  { hash: "ca8e6b5", date: "07 Dec 2026", note: "Comic-book type: Bangers and Comic Neue" },
  { hash: "a5430ec", date: "07 Dec 2026", note: "Ruby & Platinum" },
].map((f, i) => ({ ...f, src: `${BASE}making-of/${String(i + 1).padStart(2, "0")}.webp` }));

