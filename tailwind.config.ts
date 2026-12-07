import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* Dark Knight Gold: obsidian and graphite, matched to the 3D night sky and sea.
           950 is the page (obsidian), 900 cards, 700 borders (graphite). */
        ink: {
          950: "#0b0b0d",
          900: "#141416",
          800: "#1c1c1f",
          700: "#2a2a2e",
          600: "#3a3a3f",
        },
        web: {
          gold: "#d5a84b",
          bronze: "#8c6a3c",
          champagne: "#e6c27a",
        },
        /* Text: ivory for headings and key text, mist for paragraphs.
           Muted gold for buttons, actions and glow, champagne gold for small
           labels and live data, bronze for deep tones. */
        paper: "#f4efe3",
        mist: "#bdb7aa",
      },
      /* Unbounded for the hero name, tall condensed Bebas Neue for titles,
         Inter for reading, JetBrains Mono for flight data. */
      fontFamily: {
        hero: ["Unbounded Variable", "Unbounded", "Arial Black", "sans-serif"],
        display: ["Bebas Neue", "Impact", "Arial Narrow", "sans-serif"],
        sans: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
        serif: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px rgba(213,168,75,0.45), 0 0 48px rgba(213,168,75,0.25)",
        "glow-sm": "0 0 12px rgba(213,168,75,0.35)",
        glass: "0 1px 0 rgba(255,255,255,0.08) inset, 0 20px 60px -20px rgba(0,0,0,0.6)",
      },
      backgroundImage: {
        halftone:
          "radial-gradient(circle, rgba(255,255,255,0.5) 1px, transparent 1.4px)",
        "grid-fade":
          "linear-gradient(to bottom, transparent, rgba(0, 0, 0,1) 85%)",
      },
      backgroundSize: {
        halftone: "10px 10px",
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
