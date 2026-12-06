# Portfolio — Yuvaraja Selvapandi

A from-scratch 3D portfolio for a Full Stack Web Developer (MERN · Web3 · AI). The page sits in front of a WebGL world: scrolling flies the camera from section to section, a guided tour flies visitors through the page, landing on and interacting with each piece of content, and the skills section is an interactive 3D product configurator.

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
| Round-the-world trip on a folded vintage paper map: one city per section (Coimbatore → Dubai → Paris → London → New York → San Francisco → Tokyo → Singapore → home), a dotted route inked in as you scroll, a plane flying each leg, passport stamps, landmarks that pop up, and a compass | `world/TravelMap.tsx`, cities in `world/stations.ts` |
| Coastlines from Natural Earth 1:110m (public domain), baked to an 11KB land mask | `scripts/build-land-mask.mjs` → `world/landMask.ts` |
| Massive extruded 3D words, one per section | `world/GiantType.tsx` |
| Big particle icons that morph per section (`</>`, atom, braces, stack, terminal, git graph), lit by a soft beam | `world/MorphCore.tsx` |
| Clouds rush past during each flight between sections | `world/FlightClouds.tsx` |
| Real 3D star field along the flight path (near stars sweep past, far ones barely move); stars part around the cursor | `world/Starfield.tsx` |
| A few chrome shapes floating beside the path | `world/Floaters.tsx` |
| Stack Lab: 360° rotation, material/colour switching, lighting presets, exploded view, scroll-driven assembly | `three/lab/StackEngine.tsx`, `sections/StackLab.tsx` |
| Glowing project cards that tint the world on hover | `ui/TiltCard.tsx`, `sections/Projects.tsx` |
| Guided tour: chapter warps, spotlight, a guide orb and 3D avatar that touch cards, narrated callouts | `src/components/tour/`, script in `src/lib/tour.ts` |
| Terminal boot loader that waits for the WebGL world, then zooms through the screen | `layout/Preloader.tsx`, `src/lib/intro.ts` |
| Sections as panels in 3D space: they rise from the depths, lie flat to read, fly past the camera | `layout/DepthScroll.tsx` |
| Grab and throw the chrome shapes; click empty space to send a shockwave through the stars | `world/Floaters.tsx` |
| Faint deep-blue haze, baked once on the GPU | `world/Nebula.tsx` |
| Hyperspace streaks while the camera flies between sections | `world/WarpStreaks.tsx` |
| Subtle bloom (desktop); the world dims while you read | `world/PostFX.tsx`, `world.reading` in `lib/world.ts` |
| Generated ambient music, sound effects and narration | `src/lib/audio.ts`, `layout/SoundToggle.tsx` |

## Your 3D avatar

The tour guide flies with the orb, stands on each callout and points at what it is explaining. Until you add a model it uses a built-in procedural 3D guide (`src/components/tour/AiAvatar.tsx`).

To use a 3D model of yourself:

1. Create a rigged, full-body avatar from a photo with an avatar or photo-to-3D tool that exports `.glb`.
2. Add animations in [Mixamo](https://www.mixamo.com/) and combine them into one `.glb` (for example in Blender). Clip names are matched loosely, so a name only has to contain the word:
   - `fly` or `walk`: travelling between stops
   - `point`: touching an element
   - `talk`: explaining
   - `wave`: the welcome, and `celebrate` or `cheer` for the finale
   - `idle`: the fallback for anything missing
3. Save it as `public/avatar.glb`. It is detected automatically; no config change is needed.

Animation clips are optional: a model with a standard humanoid skeleton (bones named like `LeftArm`, `LeftForeArm`, `Spine`, `Head`) and no clips is posed in code for each gesture. Big exports can be slimmed with [glTF Transform](https://gltf-transform.dev/) (Meshopt geometry, WebP textures, unused face shapes removed); the current avatar went from 16.8 MB to 3.1 MB that way.

If the model has mouth blendshapes (`jawOpen`, `mouthOpen` or the `viseme_aa` family), the mouth moves while the guide speaks. Draco- and Meshopt-compressed files load fine; keep the file to a few MB so the tour starts quickly.

## Sound

Everything is generated in the browser, so there are no audio files: an ambient synth pad, effects (warps, touches, hover ticks, grab and shockwave) and narration through the browser's speech engine. Visitors choose sound on or off at the boot screen, and can toggle it with the equaliser button in the navbar. Narration quality depends on the voices installed on the visitor's device.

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
  lib/tour.ts             tour store and script: chapters of stops on data-tour elements
  components/
    layout/               navbar, footer, cursor, preloader, scroll progress
    three/                World (background scene) + world/ parts, lab/ Stack Lab engine
    tour/                 TourOverlay (director + HUD), TourRig (spotlight, orb, avatar, callouts), AvatarStage, AiAvatar, GltfAvatar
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
