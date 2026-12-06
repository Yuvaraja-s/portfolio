import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* Storm slate: the colours of the 3D sea at night, so panels read as
           part of the world. 950 is the page, 900 cards, 700 borders. */
        ink: {
          950: "#0a1218",
          900: "#111c23",
          800: "#17242c",
          700: "#24343e",
          600: "#344854",
        },
        web: {
          red: "#e4123a",
          "red-dim": "#8a0d24",
          blue: "#1f6fff",
          "blue-dim": "#123a8a",
          cyan: "#4de3ff",
        },
        /* Text: moonlight for headings and key text, mist for paragraphs.
           Accent roles: red = actions, cyan = links and live data, blue = glow and depth. */
        paper: "#d3dbe0",
        mist: "#9fb0ba",
      },
      /* Airport wayfinding: Archivo (widened for titles, see .font-display)
         and IBM Plex Mono for flight data. */
      fontFamily: {
        display: ["Archivo Variable", "Archivo", "system-ui", "sans-serif"],
        sans: ["Archivo Variable", "Archivo", "system-ui", "sans-serif"],
        serif: ["Archivo Variable", "Archivo", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px rgba(228,18,58,0.45), 0 0 48px rgba(31,111,255,0.25)",
        "glow-sm": "0 0 12px rgba(228,18,58,0.35)",
        glass: "0 1px 0 rgba(255,255,255,0.08) inset, 0 20px 60px -20px rgba(0,0,0,0.6)",
      },
      backgroundImage: {
        halftone:
          "radial-gradient(circle, rgba(211, 219, 224,0.5) 1px, transparent 1.4px)",
        "grid-fade":
          "linear-gradient(to bottom, transparent, rgba(10, 18, 24,1) 85%)",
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
