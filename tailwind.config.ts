import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#050505",
          900: "#0b0a09",
          800: "#141210",
          700: "#1f1c18",
          600: "#2f2a23",
        },
        web: {
          red: "#e0a84e",
          "red-dim": "#7a5418",
          blue: "#c8763c",
          "blue-dim": "#5c3416",
          cyan: "#f2d49b",
        },
        paper: "#f3ece0",
      },
      fontFamily: {
        display: ["Space Grotesk", "system-ui", "sans-serif"],
        serif: ["Instrument Serif", "Georgia", "serif"],
        sans: ["Space Grotesk", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px rgba(224, 168, 78,0.45), 0 0 48px rgba(200, 118, 60,0.25)",
        "glow-sm": "0 0 12px rgba(224, 168, 78,0.35)",
        glass: "0 1px 0 rgba(255,255,255,0.08) inset, 0 20px 60px -20px rgba(0,0,0,0.6)",
      },
      backgroundImage: {
        halftone:
          "radial-gradient(circle, rgba(243, 236, 224,0.5) 1px, transparent 1.4px)",
        "grid-fade":
          "linear-gradient(to bottom, transparent, rgba(5, 5, 5,1) 85%)",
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
