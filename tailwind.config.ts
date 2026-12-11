import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* Ruby & Platinum: cool obsidian base, graphite cards.
           950 is the page, 900 cards, 700 borders. */
        ink: {
          950: "#0b0c0f",
          900: "#16181d",
          800: "#1d2027",
          700: "#2a2e37",
          600: "#3a3f4a",
        },
        web: {
          /* Token names kept from the old theme; values are now Ruby & Platinum. */
          gold: "#e0213f", // ruby: primary, buttons, actions
          bronze: "#f2f4f7", // paper: secondary accents
          champagne: "#d9dee6", // platinum: highlights, labels, live data
          red: "#e0213f",
          "ruby-text": "#ea3a56", // ruby for small text: 4.9:1 on ink-950 (#e0213f is 4.2:1)
          wine: "#7a1023",
          platinum: "#d9dee6",
        },
        /* Text: off-white for headings and key text, mist for paragraphs.
           Ruby for actions, platinum for highlights. */
        paper: "#f2f4f7",
        mist: "#a3acb9",
        /* The Dark Web palette (also CSS vars in styles/tokens.css). */
        night: {
          obsidian: "#08090c",
          blood: "#b50920",
          red: "#e32636",
          graphite: "#191b22",
          steel: "#858994",
          bone: "#f4f1ee",
        },
      },
      /* Space Grotesk for headings, Inter for reading, JetBrains Mono for readouts. */
      fontFamily: {
        cinema: ["Bebas Neue", "Impact", "Arial Narrow", "sans-serif"],
        hero: ["Space Grotesk Variable", "Inter Variable", "system-ui", "sans-serif"],
        display: ["Space Grotesk Variable", "Inter Variable", "system-ui", "sans-serif"],
        sans: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
        serif: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono Variable", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glass: "0 1px 0 rgba(255,255,255,0.06) inset, 0 20px 50px -20px rgba(0,0,0,0.7)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to bottom, transparent, rgba(0, 0, 0,1) 85%)",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "0.55", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.06)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-14px)" },
        },
        "radar-sweep": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "draw-line": {
          "0%": { strokeDashoffset: "1000" },
          "100%": { strokeDashoffset: "0" },
        },
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        hover: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) rotate(0deg)" },
          "33%": { transform: "translate3d(0, -12px, 0) rotate(0.6deg)" },
          "66%": { transform: "translate3d(0, 6px, 0) rotate(-0.6deg)" },
        },
      },
      animation: {
        "pulse-glow": "pulse-glow 2.6s ease-in-out infinite",
        float: "float 5s ease-in-out infinite",
        "radar-sweep": "radar-sweep 3.2s linear infinite",
        marquee: "marquee 28s linear infinite",
        hover: "hover 7s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
