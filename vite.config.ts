import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/portfolio/",
  plugins: [react()],
  build: {
    target: "esnext",
    sourcemap: false,
    // The "three" chunk is inherently large (@react-three/fiber's <Canvas>
    // registers the full THREE namespace by design) but is lazy-loaded via
    // React.lazy in App.tsx, so it never blocks first paint.
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ["three", "@react-three/fiber"],
          motion: ["framer-motion", "gsap"],
        },
      },
    },
  },
});
