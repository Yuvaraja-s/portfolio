# Portfolio — Yuvaraja Selvapandi

A from-scratch 3D portfolio for a Full Stack Web Developer (MERN · Web3 · AI). The page sits in front of a WebGL world: scrolling flies the camera from section to section, an avatar guide can give visitors a narrated tour, and the skills section is an interactive 3D product configurator.

**Live:** https://yuvaraja-s.github.io/portfolio/

## Stack

- [Vite](https://vitejs.dev/) + React 18 + TypeScript
- [Three.js](https://threejs.org/) via [`@react-three/fiber`](https://docs.pmnd.rs/react-three-fiber) — the world, the Stack Lab and the tour guide (all lazy-loaded)
- [Framer Motion](https://www.framer.com/motion/) — cinematic reveals, 3D tilts and flips
- [GSAP](https://gsap.com/) + ScrollTrigger, [Lenis](https://github.com/darkroomengineering/lenis) — smooth scrolling and the tour's camera flights
- [Tailwind CSS](https://tailwindcss.com/) — glassmorphism design tokens
- [`@fontsource`](https://fontsource.org/) — self-hosted Space Grotesk / Instrument Serif / JetBrains Mono

## What's in the 3D

| Feature | Where |
| --- | --- |
| Scroll-controlled camera, one "station" per section | `src/components/three/world/CameraRig.tsx`, `stations.ts` |
| Mouse-responsive camera parallax, roll and FOV push | `CameraRig.tsx` |
| Massive extruded 3D typography per section | `world/GiantType.tsx` |
| Morphing particle core (sphere → knot → cube → stack → helix → galaxy) | `world/MorphCore.tsx` |
| Animated background particles, floating geometric objects | `world/ParticleField.tsx`, `world/Floaters.tsx` |
| Stack Lab: 360° rotation, material/colour switching, lighting presets, exploded view, scroll-driven assembly | `three/lab/StackEngine.tsx`, `sections/StackLab.tsx` |
| Glowing project cards that tint the world on hover | `ui/TiltCard.tsx`, `sections/Projects.tsx` |
| Guided avatar tour: letterbox, chapter cards, narration | `src/components/tour/`, script in `src/lib/tour.ts` |

## Using your own 3D avatar

The tour guide is a background-removed cut-out of your photo (`public/guide.png`, made from `public/profile.jpg`). To use a rigged 3D likeness instead:

1. Generate a 3D model from a photo with any photo-to-3D or avatar-creator tool that exports `.glb`.
2. Rig it and add animations in [Mixamo](https://www.mixamo.com/). Export clips named **Idle**, **Walk** and **Wave**, then combine them into one `.glb` (for example in Blender).
3. Put the file at `public/avatar.glb` and in `src/data/resume.ts` set:

   ```ts
   avatarModelUrl: `${BASE}avatar.glb`,
   ```

The loader scales the model to fit and cross-fades between clips as the guide walks and talks. Keep the file small (a few MB, Draco-compressed) so the tour starts quickly.

## Local development

```bash
npm install
npm run dev       # http://localhost:5173/portfolio/
npm run build     # type-check + production build to dist/
npm run preview   # serve the production build locally
```

## Deployment

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds the site and publishes `dist/` to GitHub Pages.

One-time setup: in the repo's **Settings → Pages**, set **Source** to **GitHub Actions**.

`vite.config.ts` sets `base: "/portfolio/"` for this project's Pages URL — update it if the repo is ever renamed or moved to a custom domain (`base: "/"`).

## Project structure

```
src/
  data/resume.ts          typed résumé content — the single source every section reads from
  lib/world.ts            shared 3D state (pointer, scroll station, hover accent) + section order
  lib/tour.ts             tour store and narration script
  components/
    layout/               navbar, footer, cursor, preloader, scroll progress
    three/                World (background scene) + world/ parts, lab/ Stack Lab engine
    tour/                 TourOverlay, AvatarStage, PhotoGuide, GltfAvatar
    sections/             Hero, About, Services, StackLab, Experience, Projects, Approach, Education, Contact
    ui/                   TiltCard (glass + glow), Reveal, SectionHeading, MagneticButton, StatCounter
public/
  resume.pdf              downloadable résumé
  certs/                  certificate images linked from the Education section
```

Section order in `App.tsx` must match `SECTION_IDS` in `src/lib/world.ts`; each section is a camera station.

## Notes

- Respects `prefers-reduced-motion` throughout: a static backdrop replaces the WebGL world, the Stack Lab stops auto-animating, and the tour jumps between chapters instead of flying.
- The custom cursor and hover-tilt effects are desktop-only; touch devices get the system cursor.
- The Stack Lab canvas only renders frames while it's on screen.
