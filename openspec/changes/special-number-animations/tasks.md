# Tasks

Per AGENTS.md, tests are written and run only in the last group, after the user approves the implementation.

## 1. Phrase timing

- [x] 1.1 Add a `phrase_starts()` step to `tools/sound/generate.py`. It finds the last pause of at least 150 ms in each special ball clip, in both languages, writes `web/src/assets/sound/voice/phrase-starts.json`, can run alone without regenerating clips, and is documented in the README. Verify: running it prints a start for 7 balls × 2 languages, each just before the phrase when the clip is played.
- [x] 1.2 Add `domain/special-numbers.ts` with the seven numbers, their scene ids and `sceneStartMs(ball, language, ballShownMs)`, which reads the generated timing. Verify: `npm run check` passes.

## 2. Scene engine

- [x] 2.1 Add a reusable `PixelSprite` component that renders text pixel grids with the neon palette through `PixelRaster` as crisp SVG, with optional frames swapped by CSS `steps()`. Verify: a sprite renders sharply at TV size in the sandbox.
- [x] 2.2 Add a `specialScene()` runes helper. It schedules the scene of a new special ball at `sceneStartMs`, clears it after about 3 s or when the next ball arrives, and never schedules one on the first view or a reconnect. Verify: in the sandbox the scene appears as the phrase is said and goes away when the next ball comes.
- [x] 2.3 Add a `SpecialNumberScene` overlay inside the board area of the TV `DrawView`. It does not take pointer input, stays under the floating announcements and has a still variant for reduced motion. Verify: claim announcements show above it, and with reduced motion the scene stays still.

## 3. Ducklings first (22)

- [x] 3.1 Draw and animate the 22 scene: two ducklings in sunglasses strut in with money bags and throw banknotes. Verify: the user approves it in the sandbox.
- [x] 3.2 Add a "Special numbers" sandbox group with one scenario per number that draws that ball every 6 s on the display. Verify: `?sandbox=special-22&role=display` plays the ducklings repeatedly.

## 4. The other six scenes (after the ducklings are approved)

- [x] 4.1 15 La niña bonita: a girl with pigtails and a bow waving a giant lollipop, with hearts and sparkles. Verify: user review in `special-15`.
- [x] 4.2 25 Navidad: a pine tree with blinking neon lights and a slot-machine star, presents with coins, snow. Verify: user review in `special-25`.
- [x] 4.3 33 La edad de Cristo: a long-haired, bearded Vegas-style man who looks a bit like Jesus without being him, with a halo, wings and rays of light, ascending to the sky having fun. Verify: user review in `special-33`.
- [x] 4.4 69 El divertido: a 69 under a disco ball that turns half a turn and still reads 69, with confetti. Verify: user review in `special-69`.
- [x] 4.5 88 Las dos gordas: two cheerful round showgirls with feather boas and headdresses dancing as 88. Verify: user review in `special-88`.
- [x] 4.6 90 El abuelo: a grandpa with a cane and sunglasses pulls a slot machine lever, three 7s come up, coins pour out. Verify: user review in `special-90`.
- [x] 4.7 Rebuild and republish the Cloudflare tunnel build. Verify: the tunnel serves the new bundle.

## 5. Tests (only after the user approves the implementation)

- [x] 5.1 Unit tests for `domain/special-numbers.ts`: the special numbers, and scene start times per language with and without the ball delay.
- [x] 5.2 Display screen tests with fake timers:
  - the scene appears at the phrase start for a new special ball, with sound on or off;
  - nothing appears for ordinary balls or on connect;
  - the next ball removes the scene;
  - no scene on host or player screens.
- [x] 5.3 Run `npm test`, `npm run check` and `openspec validate special-number-animations`, and fix any failures. Verify: all green.

## Workflow follow-up

- After approval: commit on `feature/special-number-animations`, merge into `develop`, archive the change, then merge `develop` into `main` when the user says so.
