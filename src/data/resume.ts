// Career start (Full Stack Web Developer, Sep 2023).
// Years-of-experience figures below are computed from this date at render time,
// so they keep advancing on their own instead of needing manual edits.
const CAREER_START = new Date(2023, 8, 1);

function yearsSince(date: Date): number {
  const diffMs = Date.now() - date.getTime();
  return diffMs / (1000 * 60 * 60 * 24 * 365.25);
}

export const yearsExperience = Math.max(1, Math.round(yearsSince(CAREER_START)));

export const profile = {
  name: "Yuvaraja Selvapandi",
  first: "Yuvaraja",
  last: "Selvapandi",
  title: "Full Stack Web Developer",
  subtitle: "MERN · Web3 / Blockchain",
  location: "Madurai, India",
  email: "yuvarajaselvapandi5@gmail.com",
  phone: "+91 9159124796",
  github: "https://github.com/Yuvaraja-s",
  linkedin: "https://linkedin.com/in/yuvaraja-selvapandi",
  instagram: "https://www.instagram.com/yuvaraja_selvapandi/",
  facebook: "https://www.facebook.com/raja.don.980967",
  whatsapp: "https://wa.me/919159124796",
  resumeUrl: `${import.meta.env.BASE_URL}resume.pdf`,
  resumeAtsUrl: `${import.meta.env.BASE_URL}resume-ats.pdf`,
  photoUrl: `${import.meta.env.BASE_URL}profile.jpg`,
  // Punchy one-liner for the Hero — kept distinct from `summary` below so the
  // same paragraph never appears twice on the page.
  tagline:
    "I turn ambitious ideas into fast, secure, production-grade systems — treating every deadline like a superpower, not a constraint.",
  summary:
    `Full Stack Developer with ${yearsExperience}+ years turning ambitious product ideas into shipped, production-grade MERN applications — with a specialty in Web3 and blockchain integration. I built and launched a decentralised staking platform from the ground up: MetaMask authentication, real-time Socket.IO updates, Redis-backed APIs, and security hardened against real-world threats (CSRF, JWT, encryption). Fast is easy — fast, secure, and correct, all at once, is the standard I hold every release to.`,
};

export const stats = [
  { value: `${yearsExperience}+`, label: "Years shipping production code" },
  { value: "13", label: "Feature modules in one platform" },
  { value: "70%", label: "API response-time cut via Redis + Mongo tuning" },
  { value: "10+", label: "Security/perf issues resolved pre-launch" },
];

export type SkillCategory = {
  key: string;
  label: string;
  skills: string[];
};

export const skillCategories: SkillCategory[] = [
  {
    key: "frontend",
    label: "Frontend",
    skills: [
      "HTML5",
      "CSS3",
      "JavaScript (ES6+)",
      "React.js",
      "Next.js",
      "Redux Toolkit",
      "Bootstrap",
      "Vite",
    ],
  },
  {
    key: "backend",
    label: "Backend",
    skills: [
      "Node.js",
      "Express.js",
      "Laravel",
      "RESTful APIs",
      "Socket.IO",
      "JWT Auth",
      "Joi Validation",
    ],
  },
  {
    key: "data",
    label: "Databases & Caching",
    skills: ["MongoDB", "Mongoose", "MySQL", "Redis", "Query Optimization", "Schema Design"],
  },
  {
    key: "web3",
    label: "Web3 / Blockchain",
    skills: [
      "Web3.js",
      "ethers.js",
      "MetaMask",
      "WalletConnect",
      "On-Chain Transactions",
      "Event Sync",
    ],
  },
  {
    key: "security",
    label: "Security & Tools",
    skills: [
      "CSRF Protection",
      "Data Encryption",
      "KYC Flows",
      "Scheduled Jobs (node-cron)",
      "Git",
      "GitHub",
    ],
  },
];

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
    company: "Renewable Energy Sector",
    period: "Sep 2023 — Present",
    location: "Coimbatore, India",
    blurb: "In-house product engineering team",
    bullets: [
      "Built and shipped a full-stack decentralised staking platform (React/Vite, Node.js, Express, MongoDB) spanning 13 feature modules including staking, KYC verification, events, and admin management",
      "Cut API response times by up to 70% on high-traffic endpoints via Redis caching and MongoDB query/index optimization",
      "Delivered real-time blockchain event notifications with Socket.IO, replacing manual refresh with instant push updates",
      "Hardened application security with CSRF protection, JWT authentication, end-to-end encryption, and a multi-step KYC document verification flow",
      "Audited the full codebase pre-launch, resolving 10+ security and performance issues including CSRF middleware and schema-level bugs",
      "Integrated Web3.js for on-chain staking interactions and MetaMask wallet authentication, syncing blockchain state with the app database",
    ],
  },
  {
    role: "Process Executive",
    company: "Outsourcing & Compliance Services",
    period: "Apr 2022 — Feb 2023",
    location: "Coimbatore, India",
    blurb: "Remote data operations team",
    bullets: [
      "Processed and validated 4,000+ records monthly with 99%+ accuracy, supporting compliance and workflow optimization initiatives",
    ],
  },
];

export type Project = {
  title: string;
  period: string;
  description: string;
  stack: string[];
  points: string[];
};

export const projects: Project[] = [
  {
    title: "MERN Stack Decentralised Staking Platform",
    period: "2025 — Present",
    description:
      "A full-stack decentralised staking platform built with the MERN stack and Web3 integration — 13 feature modules spanning staking, rewards, and identity verification.",
    stack: [
      "React",
      "Vite",
      "Node.js",
      "Express",
      "MongoDB",
      "Redis",
      "Socket.IO",
      "Web3.js",
      "ethers.js",
      "Redux Toolkit",
    ],
    points: [
      "Wallet-signature authentication (ethers.js) — members prove wallet ownership by signing a message, no passwords stored",
      "Multi-layer referral reward engine with tiered club bonuses, computed by scheduled nightly cron jobs",
      "Role-based access across member, admin, and reviewer roles, with MFA-gated admin actions and a KYC review flow",
      "Peer-to-peer lending and an admin-configurable token swap engine between supported assets",
      "Real-time Socket.IO notifications synchronized with blockchain events and staking maturity",
    ],
  },
  {
    title: "Blockchain Integrated Laravel Application",
    period: "Jun 2024 — Dec 2024",
    description:
      "A project focused on integrating blockchain technology with Laravel applications.",
    stack: ["Laravel", "PHP", "MySQL", "Blockchain"],
    points: [
      "Integrated blockchain transaction syncing into a Laravel application, improving data consistency between on-chain events and the application database",
      "Boosted API performance through database query optimization and caching strategies",
    ],
  },
];

export const education = {
  degree: "B.E. Mechanical Engineering",
  school: "Vickram College of Engineering",
  period: "2016 — 2020",
  location: "Madurai",
  note: "Different domain, same rigor — engineering fundamentals that carried straight into systems thinking.",
};

export const certifications = [
  {
    title: "Full Stack Web Development with MERN Stack & GenAI",
    issuer: "Udemy",
    year: "2025",
    note: "Production MERN patterns plus applied GenAI tooling in real builds.",
    certUrl: `${import.meta.env.BASE_URL}certs/mern-genai-2025.jpg`,
  },
  {
    title: "The Complete Full-Stack Web Development Bootcamp",
    issuer: "Udemy",
    year: "2024",
    note: "Foundations end-to-end — HTML/CSS/JS through full-stack deployment.",
    certUrl: `${import.meta.env.BASE_URL}certs/bootcamp-2024.jpg`,
  },
];
