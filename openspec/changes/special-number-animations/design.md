# Design

## Context

- The app draws all its pixel art in code. `pixel-icons.ts` describes each icon as a pixel grid, and `PixelRaster` turns the grid into SVG paths with one key per colour. That is why every icon has the same palette and stays sharp at any size.
- The TV draw view (`DrawView.svelte`) places the `NumberBoard` in the `.board` area. `revealedBalls()` shows a new ball on the board `BALL_SHOWN_MS` (2150 ms) after it is drawn, or at once with reduced motion.
- The display sound calls a ball when it is shown (`ballCallDelayMs()`). Each special ball clip says the number, the digits and then the phrase, for example "Veintidós. Dos, dos. Los dos patitos." Today nothing records when the phrase starts in the clip.
- `WinCelebration.svelte` already has neon effects built with CSS animations, such as the coin rain, the stars and the light rays. Banknotes, confetti and coins can follow the same approach.
- PixiJS is reserved for canvas scenes such as the drum. These scenes are small DOM overlays.

## Goals / Non-Goals

**Goals:**
- Seven scenes with the same look as the app's icons, crisp on a large TV.
- Each scene starts with the spoken phrase in either language, whether or not the sound is on.
- New scenes can be added as data plus a little choreography, without touching the draw view.

**Non-Goals:**
- Animations on host or player screens.
- Scenes for numbers other than the seven special ones.
- Sound effects of their own. The voice already says the phrase.

## Decisions

### 1. Scenes are drawn in code as pixel grids rendered to SVG
Each scene is made of a few sprites. Each sprite is a pixel grid written as text rows with one character per colour, the same way the `music` icon is drawn. Sprites have about 24 to 40 pixels per side and use the neon palette. `PixelRaster` renders each frame as SVG `<path>` layers with `shape-rendering: crispEdges`.
- *Alternatives:*
  - Free sprite sheets: none matches these concepts, so they would need redrawing, and their licences would need tracking.
  - PNG or GIF: blurry when scaled to a TV, and outside the app's palette.
  - PixiJS: canvas scenes only, by project rule.

### 2. Motion is frame swaps plus CSS
- **Frames:** a sprite can have two or three frames, such as wings up and down or a lever up and down. They are swapped with CSS `steps()` animations on stacked layers, so no JavaScript runs per frame.
- **Choreography:** entering, bouncing, swaying, the half-turn of the 69 and leaving are CSS keyframes.
- **Particles:** banknotes, hearts, confetti, snow and coins are small sprites with randomised delays, like the coin rain.
- **Reduced motion:** a media query stops every animation and shows the key frame.

### 3. A domain module says which numbers are special
`domain/special-numbers.ts` lists the seven numbers and their scene ids. The sound domain keeps its own phrase table, so the two stay independent. The UI keeps a registry from scene id to scene component, with one Svelte component per scene under `ui/screens/display/scenes/`. A shared `PixelSprite` component renders a sprite with its frames.

### 4. Phrase timing is measured by the generation script and generated
`tools/sound/generate.py` gets a `phrase_starts()` step.
- It reads each special ball clip in each language and finds the last pause before the phrase: the last stretch of silence of at least 150 ms.
- It writes `web/src/assets/sound/voice/phrase-starts.json` as `{ "es": { "22": 1830, … }, "en": { … } }`, in milliseconds.
- The step works on the existing clips and can run alone, without regenerating any voice.
- The file is generated and never edited by hand, like the protocol types.

The scene start is `BALL_SHOWN_MS + phraseStart[language][ball] - 400 ms`, so the scene is already on screen when the phrase is heard. With reduced motion `BALL_SHOWN_MS` is 0, because the ball is shown at once.
- *Alternative:* start the scene from the audio player's events. That would tie the scene to the sound, but the spec wants it with the sound off too, and the voice can be delayed or cut by a claim.

### 5. Timing lives in a small runes helper, the overlay in the draw view
`specialScene(drawn, language)` follows the drawn balls the same way `drawSounds` does.
- When the count grows by exactly one and the new ball is special, it schedules the scene at the start time above.
- It clears the scene after its duration, about 3000 ms, or as soon as the next ball arrives.
- A first view or a reconnect never schedules a scene.

`SpecialNumberScene.svelte` sits inside `.board` in `DrawView`, absolutely positioned with `pointer-events: none`. `FloatingAnnouncement` and `WinCelebration` already sit above the draw view, so they stay on top.

### 6. Sandbox previews
- A new sandbox group, "Special numbers", has one scenario per number. Each draws that ball every 6 s on the display, so its scene can be watched over and over.
- The existing `draw-special-numbers` scenario plays all seven in a row with the voice.
- The ducklings are built first and reviewed by the user. The other six follow the approved look.

## Risks / Trade-offs

- [Hand-drawn sprites may not look as intended at the first attempt] → Build 22 first, review it in the sandbox, and iterate before drawing the rest. Each scene can be redone on its own.
- [Phrase detection could pick the wrong pause, for example inside "Dos, dos"] → Use the last pause in the clip and print every measured start for review. A wrong value is fixed by adjusting the threshold and regenerating, never by editing the JSON.
- [Fast auto-draw intervals cut scenes short] → Accepted by the spec: a new ball ends the scene.
- [Sensitive themes: 33 and 88] → 33 is a playful Vegas character that only suggests Jesus (no cross or religious symbols beyond the halo and wings), and 88 shows cheerful, dignified showgirls. The user reviews both.
