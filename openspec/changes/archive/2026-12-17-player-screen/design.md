# Design

## Context

- **Placeholder:** `RoleScreen` shows `HostScreen` for the host role and the `SessionSummary` placeholder for display and player.
- **Session state:** it already applies every event a player receives: `ownCardAdded/Removed`, `numberMarked/Unmarked`, `claimSubmitted`, `figureResolved`, `gameFinished`, `gameCorrected`, `cardsAvailable/Unavailable`. The player's `SessionView` carries:
  - `me`;
  - `ownCards`, with layout, marks, `onPaper` and series;
  - `public.availableCards`;
  - `public.game.claims` for every claim;
  - the settlement and the stats.
- **Server:** every player command is authorized for the player role: `reserveCard`, `quickPick`, `releaseCard`, `mark`, `unmark` and `claim`, plus `renamePlayer`, `setResting` and `removePlayer` on themselves. Marking and claiming are allowed while drawing and while paused. WebSocket commands are not rate-limited; only join attempts are.
- **Host screen pattern to mirror:**
  - `HostCommands` in the application layer, which checks inputs and sends commands;
  - pure domain selectors and `allowedHostActions(view)`;
  - a Svelte context with `view`, `commands` and `can(action)`;
  - sections under tabs.
- **Leaving today:** `SessionConnection.leave()` forgets the access and ends with `left`. A revoked token ends with `lostAccess`, and `RoleScreen` sends that to the entry screen with an "access no longer valid" notice.
- **Kit-look components available:** `KitFrame`, `Button`, `Panel`, `HudCounter`, `MoneyIcon`, `KitIcon`, `Ball`, `BallEntrance`, `Drum`, `NumberBoard`, `CardGrid` (pick-marker marks), `PayoutPanel`, `TabBar`, `ConfirmDialog`, `TextField`, `NumberField`.

## Goals / Non-Goals

**Goals:**
- The same hexagonal split as the host:
  - pure domain helpers, testable without Svelte;
  - a `PlayerCommands` application service;
  - UI sections that only pick components.
- One screen that adapts to the phase, rather than tabs that appear and disappear.
- Cards readable and markable on a 360 px phone.

**Non-Goals:**
- Automatic marking, or hints about complete figures. The user chose manual play.
- Probabilities on the player screen. The server sends them only to the host.
- The display (TV) screen. It stays a placeholder for its own change.
- Any server or protocol change.

## Decisions

### 1. Screen layout: three tabs and a card catalogue view
`PlayerScreen` mirrors `HostScreen` with a `TabBar` of three tabs:

- **Game**, adapting to the phase:
  - **Card selection:**
    - an owed-amount HUD counter with the coin, and the card count;
    - quick pick;
    - a "choose cards" button that opens the catalogue view inside the tab, with a back button, as host player details do;
    - the player's cards with release buttons.
  - **Drawing and paused:**
    - the small drum and the last ball with its roll entrance;
    - HUD counters for balls and pool;
    - the paused notice;
    - the player's cards, markable and with claim buttons;
    - the board, collapsed under a "drawn numbers" panel lower down.
  - **Finished:** a figure announcement and a link to results.
- **Results:** the settlement on `PayoutPanel` and the player's own session balance.
- **Me:** rename, resting, and the two leave actions.

The default tab is Game. The tab is kept in the route, like the host's.

- *Alternative:* a separate "cards" tab. It is useless outside card selection, and a tab set that changes with the phase is confusing.

### 2. Domain helpers
- `domain/player-controls.ts`: `allowedPlayerActions(view)` returns the set of `reserve`, `quickPick`, `release`, `mark`, `claimLine`, `claimBingo`, `rest`, `rename` and `leaveSession`. It applies the phase table from the specs, the resting state and the limit of 24 cards. It also exports `quickPickMax(view) = min(24 − held, available)`, the amount owed, and `isTakingPart(view)`.
- `domain/card-filters.ts`: `browseCards(cards, filters)` returns `{ card, score }[]` for `{ favourites: Set<number>, pattern: 'even' | 'odd' | { digits: Set<number> } | null, series: number | null }`:
  - favourites filter the cards and score them;
  - the pattern only orders and scores them;
  - the series filters them.

  Ties keep card order. It is a pure function over `public.availableCards`.
- `domain/marking.ts`: `markingPlan(view, number)`:
  - returns `{ action: 'mark' | 'unmark', cards: number[] }` over the player's digital cards that contain the number;
  - if the number is marked on the tapped card, the action is unmark on every card where it is marked;
  - otherwise it is mark on every card where it is not;
  - an undrawn number returns `notDrawn`.
- `domain/claim-outcomes.ts`: maps `public.game.claims` of the player's cards to per-card states: `pending`, `rejected`, `discarded`, `won`. It also builds the announcement of the last resolved figure, with the winners' names.

### 3. `PlayerCommands`
`PlayerCommands(sender)` has:
- `quickPick(count)` and `reserve(card)`, both checked against the limits;
- `release(card)`;
- `toggle(number, plan)`, which sends one `mark` or `unmark` per card in parallel with `Promise.all`, and fails if any fails;
- `claim(card, figure)`;
- `rename(name)`, checked with the existing nickname rule;
- `setResting(resting)`;
- `leaveSession()`.

Nickname checks move from `host-inputs` to a shared `domain/nickname.ts`, reused by both.

- *Alternative:* a batch `markAll` command on the server. It would be cleaner on the wire, but it needs a protocol change for a problem that does not exist: at most 24 small messages.

### 4. Leaving the session without the "access no longer valid" notice
`SessionConnection.leaveSession(command)` sets a `leaving` flag, then sends `removePlayer`. A `token_revoked` received while leaving, or the acknowledgement, removes the stored access and ends with `left`, the same way as `leave()`. `RoleScreen` already sends `left` to the entry screen without a notice. A rejection, such as the game drawing, clears the flag and shows the error.

### 5. Clickable cards
`CardGrid` gets an optional `onnumber(number)` callback. With it, each number cell is a `<button>`:
- its accessible name is "23, marked" or "23";
- `aria-pressed` follows the mark;
- arrow keys move between cells (roving tab index), so a card is one tab stop.

Cards held on paper are rendered without the callback, with an "on paper: the host follows it" label.

Size on phones:
- the player's cards render outside the panel body padding, in a full-width list;
- cells are `min-height: 44px` and fill the width with a 1 px gap, so 9 columns fit in about 36 px each at 360 px.

A tap on an undrawn number shows a short message near the card and sends nothing.

### 6. Claim buttons per card
Each digital card in play has a footer with "Line" (claim variant) while `lineOpen`, and "Bingo" while `bingoOpen`. Each is an `ActionButton` with its own busy state.

The card frame shows the claim state as a `StatusBadge`:
- waiting → `warning`;
- rejected → `error`;
- not winner → `neutral`;
- won → `ok`, plus the `sym_ticket_winner` icon.

There is no highlight based on the card's content.

### 7. Announcements
A `FigureBanner`, an `aria-live` region in the Game tab, shows the latest resolved figure until the next figure or the next game:
- "You won the line!";
- or "Line: Ana (card 12)".

`gameFinished` switches the banner to bingo and offers "See results".

### 8. Shared results components
The host's `Settlement` uses the host context. It is split:
- a context-free `SettlementPanel(settlement, gameNumber, nicknameOf, highlightPlayer?)` used by both screens;
- the host-only correction stays where it is.

The player's balance uses their own `playerRanking` entry: games, spent, won, net.

### 9. Drum spin on every screen
`Drum` large gains `spinning`. While spinning, the large drum is replaced by the `anim_drum_spin` strip at three times `--px`, which is 96 native pixels tall like the drum, centred in the drum's box. A small `spinOnNewBall` helper in the UI layer returns `true` for 600 ms after the drawn count grows. The host also spins while its draw request is in flight.

Host and player both use it, small drum on phones and large drum from tablets. Reduced motion shows the still drum.

### 10. Appearance Purpose
The Purpose of `openspec/specs/web/appearance/spec.md` is edited directly in this change. Deltas cannot carry a Purpose, and archiving preserves it.

## Risks / Trade-offs

- [Card cells narrower than 44 px on small phones] → 36×44 minimum, recorded as a spec exception. The whole card is tappable without gaps, and the keyboard covers it too.
- [Partial failure when marking several cards, such as a reconnection mid-batch] → each card's marks come from server events, so the screen always shows the true state. The error is shown and tapping again completes it.
- [24 cards on a phone is a long list] → compact cards with the claim footer, and a jump list by card number at the top when there are more than 4 cards.
- [The catalogue can hold hundreds of cards] → render the filtered list in pages of 20 with "show more". The filters run on plain arrays, which is cheap for a few hundred cards.
- [Revocation arrives before the acknowledgement when leaving] → handled by the `leaving` flag (decision 4).
