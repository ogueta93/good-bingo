# Design

## Context

- The web foundation provides:
  - the hexagonal layout of `web/src` (`domain`, `application`, `adapters`, `ui`);
  - a `SessionConnection` that keeps the session state in sync and sends commands with replies;
  - the role shell (`RoleScreen`) and the base components.
- The host role currently renders `SessionSummary`, a placeholder.
- Everything the host controller needs already exists in the protocol:
  - every host command;
  - the public view: game, players, progress, probabilities, settlement, statistics, auto-draw;
  - the host view: host code, held cards with layouts and marks, suggested winners, link codes.
- No server change is planned. The server stays the authority for every rule; the web checks inputs only to give faster, clearer feedback.

Constraints from the project rules and earlier changes:
- reusable components;
- no hand-edited protocol types;
- Spanish and English texts;
- phones from 360 px wide;
- the licensed kit is optional and never committed;
- host codes, link codes and tokens never go to logs or external services.

## Goals / Non-Goals

**Goals:**
- A host controller that is comfortable on a phone in portrait with one hand, and that uses the extra room on a tablet.
- Game rules the web needs (allowed controls, paper card checks, complete figures) live as pure functions in `domain`, so they can be tested without a DOM.
- New visual pieces (ball, number board, card grid, QR code, countdown, tab bar, confirmation dialog) are generic components that the player and display screens can reuse.

**Non-Goals:**
- Reading paper cards from a photo. That is a separate change, and it will plug into the paper card form designed here.
- The display (TV) and player screens, PixiJS scenes, sounds, vibration and keeping the screen awake.
- Printing cards or exporting results.
- Any server or protocol change.

## Decisions

### 1. Screen structure: sections with a tab bar
The host screen keeps the `RoleScreen` shell and replaces its content with four sections:

| Section | Content |
| --- | --- |
| Game | phase, controls, last ball, board, prize pool, auto-draw, progress and probabilities, arbitration while paused, paper card registration while paused or finished |
| Players | list, add player, player detail (cards, resting, rename, remove, link code, paper cards, claiming for a card) |
| Results | settlement of the last finished game, winner correction, session totals |
| Access | host code and QR (hidden by default), regenerate |

- A `TabBar` component (`role="tablist"`, arrow keys between tabs) switches sections.
- On phones the tab bar is fixed at the bottom, within thumb reach and above the safe area.
- From 64rem wide it moves to the top, and the Game section lays out its controls and its board side by side.
- A claim banner sits above every section, so a pending claim is visible wherever the host is (spec "Pending claims stand out").
- The chosen section is kept in the route's query (`#/host/CODE?tab=players`), so a reload keeps it.

Alternative considered: one long scrolling page. Simpler, but on a phone the draw button and the player list would compete for the same screen, and arbitration needs focus.

### 2. Allowed controls as a pure function of the view
`domain/host-controls.ts` maps a `SessionView` to the set of host actions the current phase allows, following the table in the `web/host-game-control` spec and the rules of the players spec:
- resting and releasing only in card selection;
- removing only outside drawing and paused;
- late paper cards only when paused or finished before the next game;
- correction only when finished.

Components ask this function instead of comparing phases on their own, so the rules sit in one place and are unit-tested. The server still rejects anything out of place, and rejected commands are shown as translated errors.

Alternative considered: always show every control and let the server reject. It is honest about authority, but a phone screen full of controls that fail is unusable.

### 3. Host use cases over a command port
`application/host-commands.ts` exposes one method per host intention:
- `startDrawing`, `drawBall`, `setAutoDraw(seconds | null)`;
- `resolve(figure, claims)`, `registerPaperCard(player, rows)`;
- `correctWinners(line, bingo)`;
- and the rest.

Each method builds the protocol `Command` and sends it through a `CommandSender` port, which `SessionConnection` already satisfies with `send(command)`.

Methods whose inputs have web-side checks (settings, interval, nickname, paper card) run the domain check first and reject with a validation result instead of sending. The UI never builds protocol commands itself, and the use cases can be tested with a fake sender.

The composition root adds `hostCommands(connection)` to the `Services` context. The host screen receives it with the connection.

### 4. Per-control busy state
Each control that sends a command uses its own `Submission`, the existing helper that tracks busy and failure. While busy, the button shows the busy state and ignores taps, which covers double taps on draw (spec "Rejected host commands"). Errors appear in an `ErrorMessage` next to the control.

### 5. Paper card entry
`domain/paper-card.ts` turns three typed rows of five numbers into a 3×9 layout:
- each number goes to its column by range: 1–9, then decades, with 80–90 in the last column;
- the function returns the layout plus a list of problems, each tied to a cell or a column: out of range, repeated, wrong count in a row, two numbers of a row in one column, empty column, column not ascending.

The form has 15 small inputs (3 rows × 5) with `inputmode="numeric"`, `enterkeyhint="next"` and moving to the next input after two digits. Single-digit numbers move on with the keyboard's next key. A live `CardGrid` preview shows where each number lands and highlights the problems.

The same form serves registration in card selection and late registration while paused or finished. Only the explanatory text about the prize pool changes. The future photo recognizer will fill the same 15 inputs as a proposal.

Alternatives considered:
- One text field per row with space-separated numbers. Phone numeric keyboards have no space key.
- A 27-cell grid typed directly. Error-prone, because the host has to find each column by hand.

### 6. Figures against drawn balls
`domain/figures.ts` answers whether a layout's line (any full row) or bingo (all 15) is complete with a list of drawn balls. It is used to:
- highlight cards in arbitration and before claiming for a card;
- decide which cards are selectable in the winner correction (spec "Correcting the winners").

The cards of a finished game are the host's held cards of players who were not resting. Resting can only change during card selection, so at that point it still reflects who played.

### 7. Auto-draw countdown without trusting device clocks
`nextDrawAt` is a server timestamp, and a phone's clock can be off by seconds.

When an `autoDrawChanged` arrives during the drawing, the server has just set `nextDrawAt = now + interval`, because each drawn ball triggers one. So the `Countdown` component sets its local deadline to receipt time plus `intervalSeconds`.

When the screen opens or resyncs mid-interval, it uses `nextDrawAt − Date.now()`, kept between 0 and the interval. The countdown is informative: the server draws on its own clock either way.

### 8. QR codes rendered locally
- **Library:** `uqr` (MIT, no dependencies, small) encodes the text into a module matrix in the browser.
- **`QrCode` component:** draws the matrix as a single SVG path with a quiet zone and error correction level M. It is crisp at any size, prints well and does not use `{@html}`. Its label is the human-readable code shown next to it.
- **Links:** QR links are absolute addresses of the site itself (`location.origin + location.pathname`) plus the join route:
  - `#/join/CODE?link=XXXX` for a player link code;
  - `#/join/CODE?as=host&host=XXXX` for host access.

  Nothing leaves the device to build or display them.

Alternative considered: the `qrcode` package. It is more popular, but pulls several dependencies and a canvas path that is not needed.

### 9. Secret join links
- `routes.ts` learns the `host` query parameter for `join` routes.
- `JoinForm` auto-joins when the route carries `link` (already done) or `as=host` with `host`. After a successful join it calls `router.replace` instead of `router.go`. The secret link is then replaced in the address and in the history entry instead of being kept behind a new one.
- On failure the form stays with the codes filled in and the translated error, so the person sees why.
- The host code is hidden by default in the Access section. The display role never receives it, because the server only sends it in the host view.

### 10. New reusable components
| Component | Purpose |
| --- | --- |
| `TabBar` | accessible tabs for role screens |
| `Ball` | a numbered ball; with the kit, a `sym_ball_blank*` sprite colored by decade under the number as text; without it, a CSS ball |
| `NumberBoard` | 1–90 grid with drawn numbers highlighted and the last ball emphasized |
| `CardGrid` | 3×9 card with cell states (drawn, marked, problem) and an accessible description |
| `QrCode` | SVG QR with its text code |
| `Countdown` | seconds to a deadline, with an accessible live label |
| `ConfirmDialog` | wraps `Dialog` with title, consequence text, confirm (danger) and cancel |
| `ProgressMeter` | line and bingo progress for a player |

Host-specific pieces (claim banner, arbitration list, player row, settings form, paper card form, results tables) live in `ui/screens/host/`.

### 11. Results and money
- **Amount owed:** the player's card count × the configured price, or zero when resting. Shown per player for the upcoming or current game.
- **Settlement:** from the game's `settlement`.
- **Session totals:** from `stats`, including players who left marked as such.
- All amounts use the existing `formatMoney`.

### 12. A claim pauses auto-draw, recorded as its own journal entry

When a claim arrives while the game is drawing with auto-draw on, the server pauses the game in the same step. This happens in the application layer, where auto-draw lives; the domain rules for claims do not change. The claim is stored in the journal as a distinct record, a claim that pauses auto-draw, instead of as a plain device command. Replaying a journal written before this change therefore gives the same result as before: deriving the pause during replay broke an existing session journal in a manual check, because later records assumed the game was still drawing.

## Risks / Trade-offs

- [A finished game's card set is inferred from held cards and resting flags] → The inference is valid because resting and releasing only happen during card selection. It is unit-tested with a resting player and a late paper card. The server checks the correction anyway.
- [A small phone may not fit the game section] → The draw button, the pause button and the last ball stay above the fold. The board and the progress list scroll below. This is checked at 360×640 and 640×360.
- [Host code visible on screen or in a photographed QR] → It is hidden by default and shown only on demand. Regenerating revokes every other controller. Secret links do not stay in history.
- [Countdown drift] → The countdown is informative only, and the server owns the timing.
- [Claim status after a correction is not updated by the server (known since player management)] → The results show the settlement and the statistics, which are correct, rather than claim statuses of finished games.
- [Bundle growth] → `uqr` is small. The new components are plain Svelte. The bundle size is checked after building.

## Migration Plan

- No data or protocol migration.
- The host placeholder goes away and the display and player placeholders stay.
- Rolling back means reverting the web change: the server is untouched.
