# Tasks

## 1. Server: winning cards

- [x] 1.1 In `bingo-protocol`:
  - add `winning_cards: Vec<CardView>` to `GameView`;
  - add `winning_cards` to the `FigureResolved` and `GameCorrected` events;
  - raise `PROTOCOL_VERSION` to 4.

  Verify `cargo build`.
- [x] 1.2 In `bingo-application`, build the winning cards for the current game:
  - cards of won claims, then cards of settlement payouts;
  - unique, in order of first appearance;
  - empty after the next game opens.

  Fill them in the game view and in both events. Verify `cargo build` and `cargo clippy`.
- [x] 1.3 Regenerate the TypeScript protocol types and the web transcripts (`UPDATE_WEB_FIXTURES=1 cargo test -p bingo-application --test web_transcripts`). Update the protocol version used by the web app. Verify `npm run check`.

## 2. Web state and domain

- [x] 2.1 Apply `winningCards` in the session-state reducer: from snapshots, `figureResolved` and `gameCorrected`, and empty on `nextGameOpened`. Verify `npm run check`.
- [x] 2.2 Add `domain/display.ts`:
  - `closestPlayers(view, limit)`;
  - `pendingClaimants(view)`;
  - `winningCardsByFigure(view)`.

  Move `playersByCloseness` out of host-only code if needed. Verify `npm run check`.
- [x] 2.3 Add `domain/callouts.ts`: `callouts(previous, next)` for new balls, new pending claims and newly resolved figures, and nothing without a previous view. Verify `npm run check`.

## 3. Voice

- [x] 3.1 Add the `Speaker` and `VoicePreference` ports and the `BallCaller` application service:
  - an ordered queue;
  - stale balls dropped when a newer ball is queued;
  - mute cancels at once;
  - the activation state.

  Verify `npm run check`.
- [x] 3.2 Add the `WebSpeechSpeaker` and `LocalStorageVoicePreference` adapters. Wire them in `main.ts`, the services context and the test app support. Verify `npm run check`.

## 4. Display screen

- [x] 4.1 Add `DisplayScreen` and route the display role to it from `RoleScreen`. Delete `SessionSummary` and its placeholder messages. Add the es/en messages. Verify the reload and the reconnecting state.
- [x] 4.2 Card selection view: the game code, the player join QR, the players list with cards and resting, and the counters. Verify that a player joining and taking cards appears live.
- [x] 4.3 Drawing view:
  - `DrawStage` with the large drum and xl ball;
  - the board;
  - the balls and pool counters;
  - the auto-draw countdown;
  - the paused notice;
  - the live standings.

  Verify a game with auto-draw against the real server.
- [x] 4.4 `ClaimAnnouncement` for pending claims, and `WinningCards` with `CardGrid` (drawn numbers marked) and names, line kept until bingo. Verify line and bingo resolutions, a rejection and a host correction.
- [x] 4.5 Finished view with `WinningCards` and `SettlementPanel`, following corrections and returning to card selection on the next game.
- [x] 4.6 Voice toggle in the display header, the "tap to turn the voice on" prompt, the "voice not available" notice, and the callouts spoken through `BallCaller` in the current language. Verify with the real browser voice in Spanish and English, muting and reload.

## 5. Checks and documentation

- [x] 5.1 Check the display at 1920×1080, 1366×768, 1024×768 and 360×640 in both looks:
  - no horizontal scrolling;
  - board and ball readable at TV size;
  - reduced motion;
  - text growth.

  Verify `npm run check` and `npm run build` with and without the kit, and `cargo test`.
- [x] 5.2 Add a short "Display screen" section to the README: what the TV shows and how to turn the voice on. Verify `openspec validate --specs`.

## 6. Human review

- [x] 6.1 Present the display screen for review in both looks, on a TV-sized window and a phone, with the voice on.
- [x] 6.2 Apply the requested changes after review:
  - [x] a floating `Toast` confirming saved settings and added series on the host screen;
  - [x] numbers centred on the ball face;
  - [x] `PixelNumber` digits on balls, the board and cards;
  - [x] `--art-px` for ball and drum art, finer chrome (`--px` 3 px) from 1440 px wide;
  - [x] our own SVG ball (`ball-art.ts`) with decade tones, larger on the display, smaller two-digit numbers, CSS roll-in; kit ball sprites dropped; appearance spec delta updated;
  - [x] on the display, the ball is centred in the space beside the drum and grows with it up to 72 art pixels (288 px on a TV), in whole steps of 48 px; the board takes only its own width so the free space goes to the ball's column;
  - [x] board-first layout with `LiveStandings` (floating standings widget, line then bingo, animated reordering with up/down markers), our own SVG `PixelPlate`, `%` pixel glyph; `ClosestPlayers` removed; voice toggle moved beside the drum while drawing;
  - [x] our own animated SVG drum (`pixel-raster.ts`, `drum-art.ts`, `Drum.svelte`): turning cage, tumbling balls and crank, exit ball down the tube and along the tray, large ball growing from the tray; kit drum pieces dropped; appearance delta updated;
  - [x] our own casino-style SVG board (`board-art.ts`, `NumberBoard.svelte`): cabinet with BINGO sign and chasing bulbs, sunken sockets, lit 3D balls by decade, popping last ball with a halo; kit table frame dropped.

## 7. Tests (after human approval)

- [x] 7.1 Server tests:
  - winning cards in the view, in figure-resolved and in game-corrected;
  - a paper card that wins;
  - a card that won both figures, listed once;
  - emptied on the next game;
  - the protocol version.

  Verify `cargo test`.
- [x] 7.2 Web domain and application tests:
  - `standings` (line then bingo, ordering, limit, resting and card-less players left out), `pendingClaimants` and `winningCardsByFigure`;
  - `callouts`, including the first snapshot and reconnection;
  - `BallCaller` queue order, dropping stale balls, muting and activation;
  - the reducer with the new fields, through the regenerated transcripts.

  Verify `npm test`.
- [x] 7.3 UI tests:
  - the display in each phase;
  - the QR link;
  - the players list;
  - the live standings, line then bingo, and the up/down markers;
  - the claim announcement;
  - winning cards with marks;
  - the settlement following a correction;
  - the voice toggle, prompt and unavailable notice with a fake speaker;
  - the display routing in `role-shell`.

  Verify `npm test` and `npm run check`.

## Workflow follow-up

- After approval and green tests: commit on `feature/display-screen`, merge into `develop` and then `main`, and archive the change with spec sync.
