import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* Midnight black page, neutral dark cards.
           950 is the page, 900 cards, 700 borders. */
        ink: {
          950: "#0b0b0c",
          900: "#121315",
          800: "#17181b",
          700: "#26282d",
          600: "#34363c",
        },
        web: {
          /* Token names kept from older themes; values are the three-colour theme (styles/tokens.css). */
          gold: "#d4fd61", // lime: primary, buttons, actions (black text on it)
          bronze: "#f4f1ee", // bone: secondary accents
          champagne: "#f4f1ee", // bone: highlights, labels, live data
          red: "#d4fd61",
          "ruby-text": "#d4fd61", // lime for small text: 16:1 on ink-950
          wine: "#093e78", // blue: deep fills, never text
          platinum: "#f4f1ee",
        },
        /* Text: off-white for headings and key text, mist for paragraphs.
           Red for actions, bone for highlights. */
        paper: "#f4f1ee",
        mist: "#a8a9ae",
        /* The palette (also CSS vars in styles/tokens.css): red = lime, blood = blue. */
        night: {
          obsidian: "#0b0b0c",
          blood: "#093e78",
          red: "#d4fd61",
          graphite: "#17181b",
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
