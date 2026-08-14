# Portfolio — Yuvaraja Selvapandi

A from-scratch, comic/web-themed 3D portfolio for a Full Stack Web Developer (MERN | Web3). Built for speed and motion, not templates: a WebGL web-mesh backdrop, 3D flip/tilt transitions throughout, and no page-builder in sight.

**Live:** https://yuvaraja-s.github.io/portfolio/

## Stack

- [Vite](https://vitejs.dev/) + React 18 + TypeScript
- [Three.js](https://threejs.org/) via [`@react-three/fiber`](https://docs.pmnd.rs/react-three-fiber) — the WebGL web-mesh background (lazy-loaded, off-critical-path)
- [Framer Motion](https://www.framer.com/motion/) — page transitions, 3D tilts/flips, scroll reveals
- [GSAP](https://gsap.com/) + ScrollTrigger — the Experience timeline's scroll-scrubbed line draw
- [Lenis](https://github.com/darkroomengineering/lenis) — smooth scrolling
- [Tailwind CSS](https://tailwindcss.com/) — styling, with a custom comic/web design-token theme
- [`@fontsource`](https://fontsource.org/) — self-hosted Bangers / Space Grotesk / JetBrains Mono

## Local development

```bash
npm install
npm run dev       # http://localhost:5173/portfolio/
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build locally
```

## Deployment

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds the site and publishes `dist/` to GitHub Pages.

One-time setup: in the repo's **Settings → Pages**, set **Source** to **GitHub Actions**.

`vite.config.ts` sets `base: "/portfolio/"` for this project's Pages URL — update it if the repo is ever renamed or moved to a custom domain (`base: "/"`).

## Project structure

```
src/
  data/resume.ts          typed résumé content — the single source every section reads from
  components/
    layout/                navbar, footer, cursor, preloader, scroll progress
    three/                  the WebGL web-mesh background
    sections/                Hero, About, Skills, Approach, Experience, Projects, Education, Contact
    ui/                     shared primitives — ComicPanel, TiltCard, MagneticButton, SectionHeading, StatCounter
public/
  resume.pdf, resume-ats.pdf   downloadable résumé (designed + plain ATS versions)
  certs/                        certificate images linked from the Education section
```

## Notes

- Respects `prefers-reduced-motion` throughout (`MotionConfig` + a static fallback for the WebGL background).
- The custom cursor and hover-tilt effects are desktop-only; touch devices get the system cursor and static cards.
