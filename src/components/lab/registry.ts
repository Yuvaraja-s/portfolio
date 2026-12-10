import type { ComponentType } from "react";

export type LabEntry = {
  /** kebab-case, used in "#/lab/<id>" */
  id: string;
  name: string;
  /** One line, original wording. */
  summary: string;
  /** Tile height in px at desktop. */
  height: number;
  /** Scroll-driven: its single view gets room to scroll above and below. */
  scroll?: boolean;
  /** Uses WebGL (counts against the two-canvas pool). */
  gl?: boolean;
  load: () => Promise<{ default: ComponentType }>;
};

/** Every component in the lab, in build order (simplest first). */
export const LAB: LabEntry[] = [
  {
    id: "step-path",
    name: "Step Path",
    summary: "Process steps joined by one dashed line that draws itself in as you scroll, lighting each step as it arrives.",
    height: 760,
    scroll: true,
    load: () => import("./StepPath"),
  },
  {
    id: "focus-reveal",
    name: "Focus Reveal",
    summary: "A camera-style focus frame travels from word to word, stretching across the gap and bringing each word sharp.",
    height: 520,
    scroll: true,
    load: () => import("./FocusReveal"),
  },
  {
    id: "merci",
    name: "Merci",
    summary: "“Thank you” in ten languages, each arriving letter by letter in a different style, with a dot riding the front.",
    height: 420,
    load: () => import("./Merci"),
  },
  {
    id: "particle-text",
    name: "Particle Text",
    summary: "A word made of thousands of dots: sweep through it and they scatter, then spring home with a wobble.",
    height: 460,
    load: () => import("./ParticleText"),
  },
  {
    id: "showcase-card",
    name: "Showcase Card",
    summary: "A project card with a progressive blur under its title that grows into a summary, its lines coming into focus one by one.",
    height: 640,
    load: () => import("./ShowcaseCard"),
  },
  {
    id: "card-bookmark",
    name: "Card Bookmark",
    summary: "Bookmark-shaped project cards: hover, focus or tap one and its colour blooms up through drifting noise behind a ruby edge.",
    height: 520,
    load: () => import("./CardBookmark"),
  },
  {
    id: "wallet-stack",
    name: "Wallet Stack",
    summary: "Project passes stacked like a wallet: raise one and the rest slide down and tuck beneath while its detail sheet slides out.",
    height: 620,
    load: () => import("./WalletStack"),
  },
  {
    id: "tear-ticket",
    name: "Tear Ticket",
    summary: "An admission ticket whose stub tears off hole by hole as you pull it, then flutters away while a fresh one is printed.",
    height: 460,
    load: () => import("./TearTicket"),
  },
  {
    id: "receipt-printer",
    name: "Receipt Printer",
    summary: "Pick a service and a receipt feeds out line by line, gets stamped, and can be torn off, while the sky behind moves through the day.",
    height: 700,
    load: () => import("./ReceiptPrinter"),
  },
  {
    id: "night-window",
    name: "Night Window",
    summary: "A sleeper ticket whose window shows the journey: drag the train along the route and the view time-lapses from dusk through tunnels and a river to dawn.",
    height: 640,
    load: () => import("./NightWindow"),
  },
  {
    id: "intro-loader",
    name: "Intro Loader",
    summary: "A page-load intro: the subtitle rises in word by word, gives way to the initials, picture cards stream up both sides and the screen splits open onto the page.",
    height: 560,
    load: () => import("./IntroLoader"),
  },
  {
    id: "circular-slider",
    name: "Circular Slider",
    summary: "Screenshots on a true 3D ring: drag or flick it and it coasts to a stop on a whole card, the far side showing through the gaps.",
    height: 560,
    load: () => import("./CircularSlider"),
  },
  {
    id: "image-tunnel",
    name: "Image Tunnel",
    summary: "An endless corridor with screenshots on all four walls gliding towards you: click to stop, hold to rush, and it turns towards the pointer.",
    height: 600,
    load: () => import("./ImageTunnel"),
  },
  {
    id: "crumple-reveal",
    name: "Crumple Reveal",
    summary: "Paper balls on a desk: choose one and it smooths out into the picture it was, faint creases and all, while the open one crumples back.",
    height: 600,
    gl: true,
    load: () => import("./CrumpleReveal"),
  },
  {
    id: "crumple-carousel",
    name: "Crumple Carousel",
    summary: "A row of screenshots where only the centred one lies flat: its neighbours crinkle, the outer ones are paper balls, smoothing out as they reach the middle.",
    height: 560,
    gl: true,
    load: () => import("./CrumpleCarousel"),
  },
  {
    id: "pleated-strip",
    name: "Pleated Strip",
    summary: "An endless column of posters set in code, joined by paper pleats round a drum: spin it fast and the folds throw open, let go and they close as the nearest poster glides to the centre.",
    height: 680,
    gl: true,
    load: () => import("./PleatedStrip"),
  },
];
