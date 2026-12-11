import { LITE_DEVICE } from "../lib/device";

// Career start (Full Stack Web Developer, Sep 2023).
// Years-of-experience figures below are computed from this date at render time,
// so they keep advancing on their own instead of needing manual edits.
export const CAREER_START = new Date(2023, 8, 1);

function yearsSince(date: Date): number {
  const diffMs = Date.now() - date.getTime();
  return diffMs / (1000 * 60 * 60 * 24 * 365.25);
}

export const yearsExperience = Math.max(1, Math.floor(yearsSince(CAREER_START)));

const BASE = import.meta.env.BASE_URL;

export const profile = {
  name: "Yuvaraja Selvapandi",
  first: "Yuvaraja",
  last: "Selvapandi",
  title: "Full Stack Web Developer",
  subtitle: "MERN · Web3 · AI",
  email: "yuvarajaselvapandi5@gmail.com",
  phone: "+91 9159124796",
  github: "https://github.com/Yuvaraja-s",
  linkedin: "https://linkedin.com/in/yuvaraja-selvapandi",
  instagram: "https://www.instagram.com/yuvaraja_selvapandi/",
  facebook: "https://www.facebook.com/raja.don.980967",
  whatsapp: "https://wa.me/919159124796",
  resumeUrl: `${BASE}resume.pdf`,
  photoUrl: `${BASE}profile.jpg`,
  /** profile.jpg's size in pixels (width, height); update it with the photo. */
  photoPx: [758, 900] as [number, number],
  /**
   * Your rigged 3D avatar for the guided tour. Drop a .glb at public/avatar.glb
   * and it is picked up automatically; until then a built-in 3D guide is used.
   * Clips whose names contain fly/walk, point, talk, wave and idle are used.
   * Phones load avatar-mobile.glb (see LITE_DEVICE).
   */
  avatarModelUrl: `${BASE}${LITE_DEVICE ? "avatar-mobile.glb" : "avatar.glb"}`,
  tagline:
    "I build production MERN and Web3 systems end to end — from database design and REST APIs to React frontends, wallet integration and Docker deployment.",
  summary: `Full Stack Web Developer with ${yearsExperience}+ years building and shipping production MERN and Web3 applications end to end. I've built a 13-module decentralised staking platform, a multi-brand staking system with stake NFTs, an IEO token sale with KYC and on-chain USDT payments, an EV showroom inventory system, and an internal AI assistant running on Ollama and the Claude API. I care most about the parts users never see: security hardening (CSRF, JWT, admin 2FA), Redis performance tuning and Playwright end-to-end testing.`,
};

export const stats = [
  { value: `${yearsExperience}+`, label: "Years shipping production code" },
  { value: "13", label: "Feature modules in one platform" },
  { value: "70%", label: "API response-time cut with Redis + Mongo tuning" },
  { value: "10+", label: "Security & perf issues fixed pre-launch" },
];

/* ------------------------------------------------------------------ */
/* Stack layers — rendered as the exploded 3D "engine" in Stack Lab.  */
/* Order is bottom → top of the physical stack.                       */
/* ------------------------------------------------------------------ */

export type StackLayer = {
  key: string;
  label: string;
  color: string;
  blurb: string;
  skills: string[];
};

export const stackLayers: StackLayer[] = [
  {
    key: "devops",
    label: "Security, Testing & DevOps",
    color: "#e0213f",
    blurb: "The foundation: locked down, tested end to end, shipped in containers.",
    skills: ["JWT", "CSRF", "2FA (TOTP)", "Playwright", "Jest", "Docker", "Nginx", "AWS S3", "Git / GitHub"],
  },
  {
    key: "data",
    label: "Databases",
    color: "#7a1023",
    blurb: "Schemas designed for the queries that matter, cached where it counts.",
    skills: ["MongoDB", "MySQL", "Redis", "Query Optimization", "Schema Design"],
  },
  {
    key: "backend",
    label: "Backend",
    color: "#d9dee6",
    blurb: "APIs that stay fast and correct under real traffic.",
    skills: ["Node.js", "Express.js", "RESTful APIs", "Socket.IO", "Laravel (PHP)"],
  },
  {
    key: "web3",
    label: "Web3",
    color: "#e0213f",
    blurb: "Wallet sign-in, on-chain payments and contract calls wired into normal apps.",
    skills: ["Web3.js", "ethers.js", "viem", "wagmi", "WalletConnect", "MetaMask Auth", "Smart Contract Integration"],
  },
  {
    key: "frontend",
    label: "Frontend",
    color: "#d9dee6",
    blurb: "Interfaces that feel instant, on every screen size.",
    skills: ["React.js", "Next.js", "Vite", "JavaScript (ES6+)", "Redux Toolkit", "TanStack Query", "Tailwind CSS", "Material UI", "Bootstrap", "Three.js"],
  },
  {
    key: "ai",
    label: "AI Tools",
    color: "#f2f4f7",
    blurb: "LLMs as a working part of the product, not a demo.",
    skills: ["Claude API", "Ollama", "Claude Code", "Prompt Engineering"],
  },
];

/* ------------------------------------------------------------------ */
/* Services — the floating glass cards.                                */
/* ------------------------------------------------------------------ */

export type Service = {
  key: string;
  title: string;
  copy: string;
  tags: string[];
};

export const services: Service[] = [
  {
    key: "fullstack",
    title: "Full-stack products",
    copy: "From database design and REST APIs to the React frontend and Docker deployment, I build the whole system.",
    tags: ["React", "Node", "MongoDB"],
  },
  {
    key: "web3",
    title: "Web3 integration",
    copy: "Wallet sign-in with one-time nonces, USDT payments verified on-chain, stake NFTs and multi-chain payouts.",
    tags: ["wagmi", "viem", "Solidity"],
  },
  {
    key: "security",
    title: "Security hardening",
    copy: "CSRF, JWT, mandatory admin TOTP with recovery codes, KYC flows and audits before launch, not after.",
    tags: ["2FA", "KYC", "Audit"],
  },
  {
    key: "perf",
    title: "Performance tuning",
    copy: "Redis caching and MongoDB query work that cut response times by up to 70% on high-traffic endpoints.",
    tags: ["Redis", "Indexes", "Caching"],
  },
  {
    key: "ai",
    title: "AI assistants",
    copy: "Internal assistants on local Ollama or the Claude API, answering from live data with read-only tools.",
    tags: ["Claude", "Ollama", "Tools"],
  },
  {
    key: "3d",
    title: "3D web experiences",
    copy: "WebGL sites with shaders, product configurators and scroll-driven scenes, like the one you're in now.",
    tags: ["Three.js", "R3F", "GLSL"],
  },
];

/* ------------------------------------------------------------------ */
/* Experience                                                          */
/* ------------------------------------------------------------------ */

export type ExperienceItem = {
  role: string;
  company: string;
  period: string;
  location: string;
  blurb: string;
  bullets: string[];
};

export const experience: ExperienceItem[] = [
  {
    role: "Full Stack Web Developer",
    company: "Thai Green Power Solutions",
    period: "Sep 2023 — Present",
    location: "Coimbatore, India",
    blurb: "Company focused on sustainable energy solutions",
    bullets: [
      "Built and shipped a full-stack decentralised staking platform (React/Vite, Node.js, Express, MongoDB) spanning 13 feature modules including staking, KYC verification, events and admin management",
      "Reduced API response times by up to 70% on high-traffic endpoints by implementing Redis caching and MongoDB query optimization",
      "Implemented real-time blockchain event notifications with Socket.IO, replacing manual refresh with instant push updates",
      "Hardened application security with CSRF protection, JWT authentication, end-to-end encryption and a multi-step KYC document verification flow",
      "Conducted a full codebase audit, resolving 10+ security and performance issues pre-launch, including CSRF middleware and schema-level bugs",
    ],
  },
  {
    role: "Process Executive",
    company: "Personiv",
    period: "Apr 2022 — Feb 2023",
    location: "Coimbatore, India",
    blurb: "An outsourcing solutions provider",
    bullets: [
      "Processed and validated 4,000+ records monthly with 99%+ accuracy, supporting compliance and workflow optimization initiatives",
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Projects — professional work + public GitHub repositories.          */
/* ------------------------------------------------------------------ */

export type ProjectKind = "professional" | "open-source";

export type Project = {
  key: string;
  title: string;
  period: string;
  kind: ProjectKind;
  accent: string;
  description: string;
  stack: string[];
  points: string[];
  live?: string;
  repo?: string;
};

export const projects: Project[] = [
  {
    key: "multibrand",
    title: "Multi-Brand Crypto Staking Platform",
    period: "Oct 2026 — Present",
    kind: "professional",
    accent: "#e0213f",
    description: "One backend serving three separately branded staking sites plus a shared admin panel.",
    stack: ["Express 5", "MongoDB", "React 19", "Vite", "wagmi", "viem", "WalletConnect", "Solidity", "Playwright", "Docker"],
    points: [
      "Express 5 + MongoDB API with a jobs worker and transaction signer; React 19 + Vite frontends using wagmi, viem and WalletConnect",
      "Wallet sign-in with one-time nonces, stake NFTs minted from a Solidity contract, multi-chain USDT deposits and reward payouts",
      "Admin withdrawal queue, APR and settings control, audit log, role-based access and mandatory TOTP 2FA with recovery codes",
      "Playwright end-to-end suites against local test chains, Jest/Supertest backend tests, Docker and CI pipelines",
    ],
  },
  {
    key: "vaultx",
    title: "MERN Stack Decentralised Staking Platform",
    period: "2025 — Present",
    kind: "professional",
    accent: "#7a1023",
    description: "A full-stack decentralised staking platform built with the MERN stack and Web3 integration.",
    stack: ["React", "Vite", "Node.js", "Express", "MongoDB", "Redis", "Socket.IO", "Web3.js"],
    points: [
      "React/Vite frontend with MetaMask wallet authentication and Web3.js on-chain staking interactions",
      "Node.js/Express REST API with MongoDB, Redis caching and JWT-based authentication",
      "Real-time Socket.IO notifications synchronized with blockchain events",
    ],
    live: "https://vaultx.frequencychain.org",
  },
  {
    key: "ieo",
    title: "IEO: Token Sale",
    period: "Sep 2026 — Nov 2026",
    kind: "professional",
    accent: "#d9dee6",
    description: "Token sale web app where users buy tokens with USDT and track a 24-month locked balance.",
    stack: ["React 19", "Tailwind v4", "Redux Toolkit", "Reown AppKit", "wagmi", "viem", "AWS S3", "Textract", "Docker", "Nginx"],
    points: [
      "Wallet login with Reown AppKit and wagmi; USDT payments on BSC and Polygon verified on-chain with viem",
      "KYC registration with private AWS S3 document storage and Textract OCR, plus an admin review queue",
      "Admin console with TOTP login, impersonation, settings and token releases, backed by audit logs and atomic DB updates",
      "Dockerised deployment behind Nginx with Let's Encrypt TLS",
    ],
    live: "https://ieo.frequencychain.org",
  },
  {
    key: "ev",
    title: "Frequency EV Showroom Inventory",
    period: "Dec 2025 — Nov 2026",
    kind: "professional",
    accent: "#e0213f",
    description: "Full-stack inventory system for an EV showroom, from vehicle arrival to sale and delivery.",
    stack: ["React", "Node.js", "Express", "MongoDB", "JWT", "Playwright"],
    points: [
      "Auto stock numbers, vehicle lifecycle tracking (in transit to sold) and a full audit log with no hard deletes",
      "QR code per vehicle opening a customer-facing page, custom form builder, photo uploads, bookings, invoices and Excel exports",
      "Role-based user permissions with JWT; responsive Playwright tests for phone, tablet and desktop",
    ],
  },
  {
    key: "ai-assistant",
    title: "AI Office Assistant",
    period: "Oct 2026 — Present",
    kind: "professional",
    accent: "#7a1023",
    description: "Internal chat assistant that answers staff questions about company apps using live data.",
    stack: ["Claude API", "Ollama", "Qwen3", "React", "Express", "MongoDB", "MySQL"],
    points: [
      "Switchable AI engines: local Ollama (Qwen3) by default and the Claude API, with read-only tools over MongoDB and MySQL",
      "Multi-step investigation of member issues by querying data and reading each app's business rules",
      "Personal data masked before it reaches the model, every question logged, staff login with bcrypt",
    ],
  },
  {
    key: "laravel",
    title: "Blockchain Integrated Laravel Application",
    period: "Jun 2024 — Dec 2024",
    kind: "professional",
    accent: "#d9dee6",
    description: "Integrating blockchain transaction syncing into a Laravel application.",
    stack: ["Laravel", "PHP", "MySQL", "Blockchain"],
    points: [
      "Synced on-chain transactions into the app database, improving consistency between on-chain events and application data",
      "Boosted API performance through database query optimization and caching strategies",
    ],
  },
  {
    key: "visa",
    title: "VISA Associates: 3D Website",
    period: "2026",
    kind: "open-source",
    accent: "#e0213f",
    description: "Interactive 3D website for a water-solutions and safety-products company, built without a UI framework.",
    stack: ["Three.js", "GLSL", "GSAP", "Vite", "Vanilla JS"],
    points: [
      "Product studio with 360° rotation, colour and finish switching, lighting presets and exploded views",
      "Liquid shader hero, scroll-driven shape morphs and an instanced particle universe that reacts to the cursor",
      "3D brand showroom generated from crawlable HTML, with page-to-page panel transitions",
    ],
    live: "https://yuvaraja-s.github.io/VISA/",
    repo: "https://github.com/Yuvaraja-s/VISA",
  },
  {
    key: "yuvitv",
    title: "YuviTV: Live IPTV Player",
    period: "2026",
    kind: "open-source",
    accent: "#7a1023",
    description: "A free, open web player for ~9,800 live IPTV channels, filterable by language, country and category.",
    stack: ["React 19", "TypeScript", "Zustand", "hls.js", "TanStack Virtual", "R3F", "PWA"],
    points: [
      "Catalog fetched and joined in a Web Worker, validated with zod and cached in IndexedDB with background revalidation",
      "Window-virtualized channel grid and lazily loaded HLS playback",
      "Optional Cloudflare Worker relay for streams that need headers or HTTPS",
    ],
    live: "https://yuvaraja-s.github.io/YuviTV/",
    repo: "https://github.com/Yuvaraja-s/YuviTV",
  },
  {
    key: "admomentum",
    title: "AdMomentum Digital",
    period: "2026",
    kind: "open-source",
    accent: "#d9dee6",
    description: "Marketing site for a creative and growth agency, with a 3D hero and WebGL scenes throughout.",
    stack: ["React 19", "TypeScript", "Tailwind v4", "Framer Motion", "R3F"],
    points: [
      "Orbital 3D hero scene and section-level WebGL accents",
      "All copy, stats and services driven from one editable content file",
    ],
    live: "https://yuvaraja-s.github.io/admomentumdigital/",
    repo: "https://github.com/Yuvaraja-s/admomentumdigital",
  },
  {
    key: "clo",
    title: "CLO Store Front-end",
    period: "2025",
    kind: "open-source",
    accent: "#e0213f",
    description: "Store page with keyword search, pricing filters, a price-range slider, sorting and infinite scroll.",
    stack: ["React", "Redux Toolkit", "Material UI", "Axios"],
    points: [
      "Filters and sort order persist across reloads",
      "Dark mode and loading skeletons while data is fetched",
    ],
    repo: "https://github.com/Yuvaraja-s/clo-frontend-assessment",
  },
  {
    key: "mallow",
    title: "User Management Dashboard",
    period: "2025",
    kind: "open-source",
    accent: "#7a1023",
    description: "Login and user CRUD app with list views and add/edit modals.",
    stack: ["React 19", "Redux", "Redux Thunk", "React Router", "styled-components"],
    points: [
      "Redux store with async thunks over a REST API via Axios",
      "Protected routes, modal-driven create and edit flows",
    ],
    repo: "https://github.com/Yuvaraja-s/mallow-react-assessment",
  },
];

/* ------------------------------------------------------------------ */
/* Education & certifications                                          */
/* ------------------------------------------------------------------ */

/** The Field Manual: four rules held to on every build. */
export const principles: { title: string; back: string }[] = [
  {
    title: "Ship Fast, Break Nothing",
    back: "Small, reversible increments — 13 feature modules shipped to one production platform without a rollback.",
  },
  {
    title: "Secure by Default",
    back: "CSRF protection, JWT auth, and encryption aren't bolted on after launch — they're in the first commit.",
  },
  {
    title: "Real-Time First",
    back: "If a user has to refresh to see it, it isn't done. Socket.IO over stale polling, every time.",
  },
  {
    title: "Measure, Then Optimize",
    back: "Redis caching and query tuning cut API response times by 70% — backed by real metrics, not guesses.",
  },
];

export const education = {
  degree: "B.E. Mechanical Engineering",
  school: "Vickram College of Engineering",
  period: "2016 — 2020",
  note: "Different domain, same rigor: engineering fundamentals that carried straight into systems thinking.",
};

export type Certification = {
  title: string;
  issuer: string;
  year: string;
  note: string;
  certUrl?: string;
  /** The certificate image's size in pixels (width, height); update it with the image. */
  certPx?: [number, number];
};

export const certifications: Certification[] = [
  {
    title: "The Complete AI Guide: Learn ChatGPT, Claude & Generative AI",
    issuer: "Udemy",
    year: "2026",
    note: "Applied LLM work: prompting, tool use and building with the Claude API.",
  },
  {
    title: "Full Stack Web Development with MERN Stack & GenAI",
    issuer: "Udemy",
    year: "2025",
    note: "Production MERN patterns plus applied GenAI tooling in real builds.",
    certUrl: `${BASE}certs/mern-genai-2025.jpg`,
    certPx: [1100, 818],
  },
  {
    title: "The Complete Full-Stack Web Development Bootcamp",
    issuer: "Udemy",
    year: "2024",
    note: "Foundations end to end, from HTML/CSS/JS through full-stack deployment.",
    certUrl: `${BASE}certs/bootcamp-2024.jpg`,
    certPx: [1100, 818],
  },
];
