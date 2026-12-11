import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/** Preload the title font (Bebas Neue, latin) so the hero title paints in it. */
function preloadTitleFont(): Plugin {
  return {
    name: "preload-title-font",
    apply: "build",
    transformIndexHtml(_html, ctx) {
      const file = Object.keys(ctx.bundle ?? {}).find((f) => /bebas-neue-latin-400-normal[^/]*\.woff2$/.test(f));
      if (!file) return [];
      return [
        {
          tag: "link",
          attrs: { rel: "preload", as: "font", type: "font/woff2", href: `/portfolio/${file}`, crossorigin: "" },
          injectTo: "head",
        },
      ];
    },
  };
}

export default defineConfig({
  base: "/portfolio/",
  plugins: [react(), preloadTitleFont()],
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
