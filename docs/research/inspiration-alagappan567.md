# Inspiration notes: alagappan567's 3D site showcases

Research notes kept so future work on this portfolio can reuse them. Source:
the public repositories of github.com/alagappan567 (29 repos, read 2026-12-07).
These are ideas and techniques only; nothing here is copied code or assets.

## What those sites are

Mostly client/concept sites with a "making of" write-up (screenshots, prompts,
pseudocode). Three have source: `cafe-3d-scroll`, `travel-agency`, `spiderman`
(all Next.js + GSAP ScrollTrigger + Lenis, some with React Three Fiber).

| Repo | Signature idea |
| --- | --- |
| cineverse-showcase | Ring of screens: drag with velocity + friction, snap to nearest, auto-advance (5.2 s) with progress bar; sky tinted with a colour sampled from the front poster; 3D seat picker with camera presets and an auto tour |
| vikram-nila-wedding | One persistent R3F canvas; each section owns a range of one camera path; scene groups mount ahead of the camera to warm shaders, released after; instancing; adaptive pixel ratio |
| 3d-table-booking | Walkable 3D room; bloom, sun shafts, film grain, Day/Sunset/Night colour grades; poster frame first, heavy scene loads behind; glTF-Transform (meshopt + WebP); booking ends with a reference code and an .ics "Add to calendar" |
| restaurant-premium | "Set your own table": tap items, a live ticket builds and carries into the booking form; expanding photo strips (hover desktop, scroll-opened on phones); pinned horizontal card reel that wobbles with scroll speed; 3D menu book turned by scroll; drag-wipe between two videos |
| lays-crunch-experience | Fixed canvas shared by all sections; arc carousel with shortest circular distance + damped lerp; theme swapped through CSS variables per item; preloader that shows real asset progress; stable mobile viewport (ignore URL-bar resizes) |
| kilnhouse-tin-can | One object (a can) flies through the whole page on one ScrollTrigger timeline; scrubbed "pour" sequence |
| vinara-website-build-story | Scroll-scrubbed hero from a drone video cut into frames; draggable curved card arc with a text ribbon; mobile rule: every card grid becomes a horizontal swipe row; built from ~240 one-line screenshot prompts |
| perfume-ecorce | 3D word tunnel; notes orbiting the product; draggable arc of images; Fraunces + Manrope |
| spiderman / cafe-3d-scroll (source) | Canvas 2D frame sequence (130–300 JPG frames) scrubbed by ScrollTrigger with timed captions per frame range; flex-expanding gallery (active card flex 5, others 1); seamless GSAP marquee |
| travel-agency (source) | Dotted world map with animated route arcs; "constellation" testimonials (photos floating on a star field); magnetic buttons; video preloader with a 5 s fail-safe |

## Recurring "premium" techniques

1. One fixed WebGL canvas behind the DOM, driven by shared scroll state (this site already does this).
2. Scroll progress mapped to a camera path / object pose, chapter by chapter (this site: camera stations).
3. Scroll-scrubbed image sequences for cinematic moments (heavy: 57–92 MB of frames in those repos; use WebP/AVIF and fewer frames).
4. Preloaders that are part of the story and show real progress.
5. Drag carousels with momentum, snap, auto-advance and wrap.
6. Colour sampled from the focused item retints the scene (this site: `world.accent` on hover).
7. Selection flows that end in a tangible artefact: a ticket, a reference code, an .ics file.
8. Asset pipeline: glTF-Transform meshopt + WebP, instancing, staged shader warm-up, adaptive DPR.
9. Phones keep the same composition; grids become swipe rows; taps replace hover.
10. "How it was built" write-ups with screenshots and prompts, used as credibility.

## Candidate enhancements for this portfolio (ranked)

1. **Project brief builder** ("set your own table" for services): pick services, budget, timeline → live ticket → prefilled email/WhatsApp + .ics for a call.
2. **Making-of page**: how this site was built (stack, camera stations, tour, palette research, before/after screenshots).
3. **Case-study chapter**: pinned scroll walkthrough of one real project (staking platform) with captions timed to scroll.
4. **Compress the avatar GLBs** with glTF-Transform meshopt + WebP (3.1 MB / 1.6 MB today).
5. **Crate auto-advance + progress bar**, and tint the world from the front sleeve.
6. **World moods**: a Night / Dawn / Noir grade switch.
7. **Repo constellation**: real GitHub repos as stars (only real data; no invented testimonials or clients).
8. **Scroll-scrubbed hero sequence**: only with real footage/renders, kept small.

## Built so far (Dec 2026)

| Idea | From | Where in this site |
| --- | --- | --- |
| Split-panel loader reveal, film grain, kicker labels, glowing accent word, flip clock | spiderman | SplitDoor, globals.css, SectionHeading, FlipClock (Experience) |
| Pinned chapter told in acts, snap-scroll stat cards | spiderman | CaseStudy (Work) |
| Brief builder ending in a ticket, reference code and .ics | restaurant-premium, 3d-table-booking | BriefBuilder (Contact) |
| Making-of page with a scroll-scrubbed sequence of real frames | vinara build story, spiderman | `#/making-of` |
| Drag-wipe between two images | restaurant-premium | Making-of: "Then and now" |
| Flex-expanding image strip (tap on phones) | cafe-3d-scroll, restaurant-premium | Making-of: "Every look" |
| Auto-advance with progress bar, world tinted by the front item | cineverse-showcase | Projects crate |
| Colour grades | 3d-table-booking | Mood switch (Noir / Ruby dusk / Platinum dawn) |
| Constellation of real items | travel-agency | RepoConstellation (Work) |
| Seamless marquee that reacts to scroll speed | cafe-3d-scroll, restaurant-premium | VelocityMarquee (Hero) |
| Text on a curved path, turning with scroll | vinara | TextRing on the About ID card |
| Stable mobile viewport for the canvas | lays-crunch-experience | World canvas sized to 100lvh |
| glTF-Transform meshopt + WebP | 3d-table-booking | public/avatar.glb |

Not taken: dotted world map with routes and testimonial constellations (would need client data the site
does not have), drone-footage hero (no real footage), 3D menu book and word tunnel (overlap with the
existing education pad and giant type).
