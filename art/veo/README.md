# Veo kit: six cinematic chapter clips

Six starting frames (`ch1-start.jpg` … `ch6-start.jpg`, rendered in Blender with
cameras recorded in `art/blender/shots/`) and the prompts to turn each into a clip
in Google Flow (or the Gemini app). The 3D avatar is later drawn with the same
camera, so **the framing must not change** and the camera may only hold still or
push in slowly.

Start with **chapter 1** and send it back before doing the rest.

## Step 1: make the frame photoreal (Gemini, Nano Banana)

Upload `chN-start.jpg` to Gemini and paste:

```text
Make this photograph ultra realistic, like a frame from a feature film shot on a cinema camera at night. Keep the framing, camera angle, perspective and every building, object and light exactly where they are: do not move, add or remove anything, do not crop or zoom. Improve only materials, textures, lighting, reflections, rain and atmosphere. No people, no text, no logos. 16:9.
```

Check it against the original: if anything moved or was added, try again. Download it.

## Step 2: make the clip (Flow → Frames to Video, or Gemini → Video)

Settings: **Veo 3.1 (Quality)**, **16:9**, **8 seconds**, **1080p**. Starting frame:
the photoreal frame from step 1. Paste the chapter's prompt below. Sound is not
used, so ignore it.

Every prompt ends with the same camera rule. Do not remove it.

### Chapter 1 — rooftop (do this one first)

```text
Night, light rain over Manhattan seen from this rooftop. Rain falls steadily and glistens on the roof and parapet, mist drifts slowly between the towers, the avenue far below glows sodium orange with car tail lights moving along it, windows flicker now and then, a red aircraft beacon blinks on a distant tower. Cinematic, film grain, deep blacks. Camera: locked off on a tripod, or one very slow, steady push forward; no pan, no tilt, no orbit, no shake, no cuts. No people, no text.
```

### Chapter 2 — the street from above

```text
Night, steady rain on a narrow brick street seen from above. Rain streaks through the lamp light, puddles ripple, steam rises from a manhole, cars drive slowly along the wet street with red tail lights, a window light switches off. Cinematic, film grain, deep shadows. Camera: locked off on a tripod, or one very slow, steady push forward; no pan, no tilt, no orbit, no shake, no cuts. No people, no text.
```

### Chapter 3 — the lab

```text
A dark concrete workshop lab at night. Dust drifts through the light of the red work lamp, the monitor glow flickers softly, rain runs down the high window and its shadows crawl over the walls, a wisp of vapour rises from the glassware on the bench. Cinematic, shallow depth of field, film grain. Camera: locked off on a tripod, or one very slow, steady push forward; no pan, no tilt, no orbit, no shake, no cuts. No people, no text.
```

### Chapter 4 — the multiverse

```text
Night, rain on this avenue, then reality splits: a tall glowing rift slowly opens in the air above the street, and through it a different city of a parallel world is visible, its light spilling onto the wet asphalt; the rift's edges ripple like heat over water. Rain keeps falling, reflections shimmer, traffic lights change. Cinematic, film grain, deep blacks, one crimson accent. Camera: locked off on a tripod, or one very slow, steady push forward; no pan, no tilt, no orbit, no shake, no cuts. No people, no text.
```

### Chapter 5 — the storm

```text
A violent storm over Manhattan at night seen from this ledge. Heavy rain sweeps across in gusts, low clouds churn and are lit from inside by flashes of lightning, the city lights shimmer through the rain. Cinematic, film grain, deep blacks. Camera: locked off on a tripod, or one very slow, steady push forward; no pan, no tilt, no orbit, no shake, no cuts. No people, no text.
```

### Chapter 6 — dawn

```text
Dawn after the rain over the New York skyline. The orange haze slowly brightens behind the towers, the last lit windows switch off one by one, thin mist drifts over the rooftops, a few birds cross far away. Cinematic, soft contrast, film grain. Camera: locked off on a tripod, or one very slow, steady push forward; no pan, no tilt, no orbit, no shake, no cuts. No people, no text.
```

## Step 3: send them back

Name the files `ch1.mp4` … `ch6.mp4` (and `ch1-frame.png` … for the photoreal
frames) and either upload them to this folder on GitHub (Add file → Upload files,
on the `claude/epic-planck-w9zdoo` branch) or attach them in the chat. The site
work (compression, the avatar's camera, light, shadow and depth match, the shared
grade and rain) happens from there.

Check each clip before sending: the camera must not swing or zoom away, and the
first frame must match the starting frame.
