# Tasks

## 1. Setup

- [x] 1.1 Add `uqr` as an exact dependency in `web/package.json`; verify `npm ci`, `npm run check` and `npm run build` succeed and note the bundle size

## 2. Domain

- [x] 2.1 Implement `domain/host-controls.ts`: the set of host actions allowed by a session view (phase table of the game control spec, resting and releasing in card selection, removing outside drawing and paused, late paper cards when paused or finished, correction when finished, nothing when closed, draw not offered with an empty drum); verify `npm run check` succeeds
- [x] 2.2 Implement `domain/paper-card.ts`: three rows of five numbers to a 3×9 layout plus problems tied to cells or columns (out of range, repeated, wrong row count, two numbers of a row in one column, empty column, column not ascending); verify `npm run check` succeeds
- [x] 2.3 Implement `domain/figures.ts` (line and bingo complete with drawn balls) and host selectors: cards of a player from held cards, cards of the current or finished game, pending claims per figure, players ordered by closeness to winning, amount owed per player; verify `npm run check` succeeds

## 3. Application

- [x] 3.1 Define the `CommandSender` port and implement `HostCommands` with one method per host intention, building protocol commands and running the domain checks (settings, interval 3–60, nickname, paper card) before sending; add it to `Services` in `main.ts`; verify `npm run check` succeeds

## 4. Reusable components

- [x] 4.1 Add `TabBar` (tablist with arrow keys, bottom on phones, top from 64rem) and `ConfirmDialog` (on top of `Dialog`, danger confirm and cancel); verify in `npm run dev` with the keyboard
- [x] 4.2 Add `Ball` (CSS look, kit `sym_ball_blank*` sprite by decade when present, number as text), `NumberBoard` (1–90 with drawn and last ball) and `CardGrid` (3×9 with drawn, marked and problem states and an accessible description); verify in `npm run dev` with and without `VITE_ASSET_KIT=off`
- [x] 4.3 Add `QrCode` (SVG path from `uqr` with quiet zone and level M, text code beside it), `Countdown` (deadline from receipt time plus interval, clamped fallback from `nextDrawAt`, live label) and `ProgressMeter`; verify a QR scans with a phone camera in `npm run dev`

## 5. Host screen

- [x] 5.1 Create `ui/screens/host/HostScreen.svelte` inside the role shell with the Game, Players, Results and Access sections, the section kept in the route (`?tab=`), and the claim banner above every section; route the host role to it and keep `SessionSummary` for display and player; verify in `npm run dev`
- [x] 5.2 Game section: phase, last ball, board, prize pool, draw, pause and resume, start drawing, empty drum notice, next game, close session with confirmation, all driven by the allowed actions and each with its own busy state and error; verify a full game against the real server in `npm run dev`
- [x] 5.3 Settings in card selection: price, percentages with host share and the over-100 check, and adding series; verify in `npm run dev` that other devices see the new values
- [x] 5.4 Auto-draw controls (on with interval, change, off) with the countdown, suspended while paused; verify in `npm run dev` that balls arrive on time and the countdown restarts on each ball
- [x] 5.5 Progress and probabilities list ordered from the closest to winning; verify in `npm run dev` during a game with several players

## 6. Claims

- [x] 6.1 Claim banner with player, figure and ball, and one-tap pause; verify in `npm run dev` with a player claiming from another browser
- [x] 6.2 Arbitration while paused: pending claims per open figure with the card against the drawn balls, suggested winners preselected, resolve with at least one selected, line keeps the game paused and bingo shows the results; verify in `npm run dev` including a tie
- [x] 6.3 Claiming for a card: choose the player and the card, see it against the drawn balls, claim line (if open) or bingo; verify in `npm run dev` with a paper card

## 7. Players and paper cards

- [x] 7.1 Player list with cards, amount owed, connection, resting and linked status, and add player; verify in `npm run dev`
- [x] 7.2 Player detail: cards (paper or digital), rename, resting, remove with confirmation, release a resting player's cards with confirmation; verify in `npm run dev` the phase rules
- [x] 7.3 Link codes: generate, show as text and QR with the absolute join link, replace on regeneration, disappear when used; verify in `npm run dev` by scanning with a phone on the same network or opening the link in another browser
- [x] 7.4 Paper card form: 15 numeric inputs with next-field movement, live `CardGrid` preview with problems, registration in card selection with the server's outcome, late registration while paused or finished with the pool message, release with confirmation; verify in `npm run dev`

## 8. Results, corrections and access

- [x] 8.1 Results section: settlement of the last finished game and session totals per player, including players who left; verify in `npm run dev` after two games
- [x] 8.2 Winner correction: choose line winners (possibly none) and at least one bingo winner among the game's cards, only complete cards selectable, recalculated results shown; not offered after the next game opens; verify in `npm run dev`
- [x] 8.3 Access section: host code hidden until shown, text and QR with the host join link, regenerate with confirmation; verify in `npm run dev` that a second browser joins by the link and is disconnected after regenerating

## 9. Join links

- [x] 9.1 Add the `host` parameter to join routes, auto-join as host controller from such links, use `router.replace` after any secret link joins, keep the form with codes and error on failure; verify in `npm run dev` that going back does not return to the secret link

## 9b. Server

- [x] 9b.1 Pause the game when a claim arrives while drawing with auto-draw on (application layer, both player and host claims, replay-safe through the journal); verify `cargo build` and, in `npm run dev`, that a bot's claim stops auto-draw and shows the arbitration

## 10. Translations, layout and documentation

- [x] 10.1 Add every new text to `messages/es.json` and `messages/en.json`; verify `npm run check` succeeds and both languages show no keys
- [x] 10.2 Check the host screen in the browser at 360×640, 640×360, 768×1024, 1024×768 and 1920×1080: draw, pause and last ball above the fold on phones, no horizontal scrolling, 44 px targets, keyboard use; verify `npm run check` and `npm run build`
- [x] 10.3 Update the README web section with the host controller and the secret join links; verify the documented steps

## 11. Human review

- [x] 11.1 Present the host controller for review with a summary of the screens and decisions
- [x] 11.2 Apply the requested changes after review

## 12. Tests (after human approval)

- [x] 12.1 Domain tests: allowed actions per phase and state, paper card layout and every problem, figures complete with drawn balls, cards of a finished game with a resting player and a late paper card, closeness ordering and amounts owed; verify `npm test` passes
- [x] 12.2 Application tests: `HostCommands` builds the right commands and refuses invalid inputs without sending, with a fake sender; verify `npm test` passes
- [x] 12.3 Component tests: `TabBar` keyboard use, `ConfirmDialog`, `NumberBoard`, `CardGrid` states, `QrCode` renders a scannable matrix for a known text, `Countdown` with fake timers; verify `npm test` passes
- [x] 12.4 Host screen tests with a fake transport: controls per phase, draw busy state, rejected command error, claim banner and arbitration with suggested winners, paper card form, link code QR, host code hidden by default and regeneration confirmation, secret join links replaced in history; verify `npm test` and `npm run check` pass

## Workflow follow-up

- After approval and green tests: commit on `feature/host-controller`, merge into `develop` and then `main`, and archive the change with spec sync.
