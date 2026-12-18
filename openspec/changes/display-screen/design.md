# Design

## Context

- **Display role today:**
  - the device joins with the game code and gets a display token;
  - it receives the public view and every public event;
  - `RoleScreen` shows the `SessionSummary` placeholder for it.
- **Already in the public view:**
  - drawn balls, phase, prize pool and auto-draw (`nextDrawAt`);
  - players with cards, resting flag and `progress` (line and bingo, as percentages);
  - claims with status;
  - the settlement and the stats.
- **Missing from the public view:** the layout of other players' cards. Claims and payouts carry only card numbers. Layouts exist only in the host view (`heldCards`) and in each player's own view.
- **Server pieces:**
  - `Views::card_view(card)` builds a `CardView` for any card of the session, paper cards included;
  - `Notices` turns domain events into protocol events: `FigureResolved` sends all claims, and `GameCorrected` sends the settlement and the stats;
  - `PROTOCOL_VERSION` is 3.
- **Web pieces to reuse:**
  - `DrawStage`, which is the drum and the ball entrance with the spin;
  - `NumberBoard` in the kit's table frame;
  - `HudCounter`, `Countdown`, `ProgressMeter`, `QrCode`, `CardGrid` and `SettlementPanel`;
  - `siteLink` for join links;
  - `playersByCloseness` in `host-selectors`, which is pure and uses public data only;
  - the session-state reducer and its transcript test, which checks that applying events gives the same view as the server.

## Goals / Non-Goals

**Goals:**
- A TV screen that reads well from across a room at 1920×1080. It stays usable on a laptop or a phone, as every screen must.
- Speech behind a port, so the domain decides what to say, the UI turns it into words, and an adapter speaks it.
- The smallest server change that makes winning cards public.

**Non-Goals:**
- Recorded voices or sound effects. Only the browser's speech synthesis is used.
- Probabilities on the TV. The server sends them to host controllers only.
- Controls on the TV, such as drawing from it. The host controller does that.
- Photo recognition of paper cards. That is a later change.

## Decisions

### 1. Winning cards in the protocol
- `GameView` gains `winningCards: Vec<CardView>`.
- The `FigureResolved` and `GameCorrected` events gain `winningCards` with the full current list. Sending the full list avoids diffing on the client.
- `nextGameOpened` already resets the game on the client, and the reducer empties the list there.
- The application computes the list from the current game:
  - the cards of claims with status won;
  - plus, once there is a settlement, the cards of its payouts, because corrections can name winners that never claimed;
  - kept unique, in order of first appearance.
- `PROTOCOL_VERSION` goes to 4.
- The web transcripts are regenerated. The reducer test then proves the client applies the new fields like the server.

*Alternative:* a layout on each `ClaimView`. Rejected because corrected winners may have no claim, and the layout would also go to losing claims.

### 2. Screen layout
`DisplayScreen` has no tabs. It switches on the phase:

- **Card selection:**
  - left: the game code in pixel type and a large `QrCode` with the player join link;
  - right: the players list (name, cards, resting) with HUD counters for players, cards, price and pool.
- **Drawing or paused:**
  - a three-column grid on landscape screens, in order of importance: the board, the ball, the standings;
  - left: `LiveStandings`, a floating widget in the style of a TV race leaderboard: a header plate with the figure followed, then one row per player with a position badge (gold, silver, bronze, then plain), the name and the percentage in pixel digits. Rows are keyed and use `animate:flip`; rows that changed place show an up or down arrow for 2.5 s. Data comes from `standings(view)`: line progress while the line is open, bingo progress after;
  - centre: `NumberBoard`, as large as the screen height allows;
  - right: the voice toggle, `DrawStage` with the drum and the ball filling the space beside it, the counters, the `Countdown` and the winning cards;
  - on portrait or narrow screens the board comes first, then the stage, then the standings.
  - The widget's plates are our own SVG pieces: `PixelPlate` draws a 7×7 pixel bevel plate (outline, light, body, shade) as a 9-slice `border-image`, so it stays sharp at any `--px`.
- **Overlays and strips:**
  - a `ClaimAnnouncement` covers the top of the screen while any claim is pending;
  - `WinningCards` shows the resolved figures with `CardGrid`, marks and names. Drawn numbers use the pick-marker class, since nobody marks on the TV.
- **Finished:** `WinningCards` with `SettlementPanel`.

The role shell header stays: game code, status, language and leave. On the display it gets a voice toggle.

Large type comes from the existing scale. `--px` is 4 from 1440 px, and text grows with the viewport up to twice the base size. Display-only sizes, such as the game code and the ball, use `clamp()` on viewport units.

### 3. Domain helpers
`domain/display.ts`:
- `standings(view, limit = 10)` picks the figure (line while it is open, then bingo), keeps players taking part (not resting, with cards), orders them by that figure's progress, then the other figure's, then name, and returns name and rounded percentage;
- `pendingClaimants(view)` returns the pending claims with their names;
- `winningCardsByFigure(view)` returns `{ figure, cards: { card, nickname }[] }[]`, line first.

`playersByCloseness` and the nickname helpers move or are imported so that neither depends on host-only code.

### 4. Ball calling
- **Domain:** `domain/callouts.ts` has `callouts(previous: SessionView | null, next: SessionView): Callout[]`, a pure function. A `Callout` is:
  - `{ kind: 'ball', number }`;
  - `{ kind: 'claim', nickname, figure }`;
  - `{ kind: 'won', figure, nicknames }`.

  It compares two consecutive views:
  - new balls appended;
  - claims that appear as pending;
  - figures whose winners appear.

  With `previous === null`, as on the first snapshot or a reconnection snapshot, it returns nothing, so past balls are never spoken. A reconnection snapshot is also treated as "no previous" for the same reason.
- **Application:** `BallCaller(speaker, preference)`:
  - keeps a queue;
  - takes callouts with the phrases already built by the UI for the current language;
  - speaks them one by one through the `Speaker` port;
  - drops everything on mute.
- **Ports:**
  - `Speaker { available: boolean; speak(text, lang): Promise<void>; cancel(): void }`;
  - `VoicePreference { load(): boolean; save(on: boolean): void }`.
- **Adapters:**
  - `WebSpeechSpeaker` uses `speechSynthesis` and `SpeechSynthesisUtterance` with `lang` set to `es-ES` or `en-GB`, and picks a matching voice when one exists;
  - `LocalStorageVoicePreference` stores the choice under `good-bingo.voice.v1`. The default is on.
- **Words:** messages build the phrases, for example `call_ball` = "{number}. {digits}", where digits are "4, 2". The speech engine reads the numerals in the utterance's language, so no number-to-words table is needed.
- **Unlocking:**
  - browsers block speech until the page has had a user activation. The adapter exposes `needsActivation()` from `navigator.userActivation?.hasBeenActive`, assuming activation is needed when the API is missing;
  - while the voice is on and activation is needed, the display shows a large "Tap to turn the voice on" button. The tap counts as the activation and speaks a short confirmation.
- **Wiring:** the services context gains `speaker` and `voicePreference`, created in `main.ts` and faked in tests.

### 5. Routing
`RoleScreen` routes `display` to `DisplayScreen`. `SessionSummary` then has no role left and is deleted, with its placeholder messages.

### 6. Crisp numbers and finer chrome (from review)

- Numbers on balls, the board and cards are drawn by a `PixelNumber` component: our own 5×7 digit glyphs as an SVG with crisp edges, sized in whole pixels (`--dot`). Pixelify Sans digits are not on a pixel grid and blur at small sizes. A visually hidden text copy keeps the number readable by screen readers and tests.
- Balls are our own art, not the kit's: `ball-art.ts` computes a 48×48 pixel ball (outline, lit shading and a white face) from a lighting formula, rendered as SVG paths whose fills are mixed from one `--tone` color. Each decade has its own tone. The sprite is never traced, so nothing derived from the kit is committed. One-digit numbers are drawn at double size; two-digit numbers at single size with a two-pixel gap, both centred on the face.
- The kit's ball-roll animation is replaced by a CSS roll-in, since it showed the kit's ball in other colors. The drum still spins with the kit animation.
- The kit's x2 and x4 sprites are nearest-neighbour copies of x1, so they add no detail; x1 with `image-rendering: pixelated` at whole multiples stays the source.
- A new `--art-px` scale sizes the ball and drum art; `--px` keeps sizing the chrome (frames, buttons, counters). From 1440 px wide, `--px` stays at 3 px while `--art-px` goes to 4 px: frames look finer on a TV and the ball stays large.
- Host feedback: a reusable `Toast` confirms saved settings and added series.

### 7. Our own animated drum (from review)

- `drum-art.ts` paints an 80×96 pixel drum with a small `PixelRaster` helper (cells → one SVG path per color), the same way as the balls: glass shading from a lighting formula, a gold rim, steel knobs, gold posts, a steel exit tube, a tray, a red base with a "BINGO" sign in our own 5×7 letters and blinking lights. Nothing is traced from the kit; the kit's drum sprites and spin animation are no longer used.
- Moving parts are pre-rendered as 8 pixel frames (three cage wires turning about the horizontal axle, 11 balls tumbling, the crank turning) and shown one at a time with a stepped CSS animation, like a sprite sheet but sharp at any size.
- Colors come from `--drum-glass`, `--drum-metal`, `--drum-steel` and `--drum-base`; every shade is a `color-mix` of those, so the drum can be recolored with four variables.
- A new ball: the drum turns three cycles (1.2 s); from 1 s a small ball in the drawn ball's color drops down the tube and rolls along the tray in whole-pixel steps (0.7 s); from 1.65 s the large ball grows from the tray end. While the host waits for the server the drum keeps turning. A page that opens with a ball already drawn shows it with the plain roll-in.

### 8. Our own casino board (from review)

- `board-art.ts` paints a 201×199 pixel flashboard with `PixelRaster`: a red cabinet with gold trim, a sign with "BINGO" in double-size pixel letters between two stars, a dark panel and a ring of 3×3 bulbs on the frame. Nothing comes from the kit; the kit's table frame is no longer used.
- Each of the 90 numbers is a 17×17 cell. A socket template (sunken, rim lit bottom-right) and a lit-ball template (the shared `ballLayers` shading, without a face) are SVG symbols reused with `<use>`, so 90 cells stay light. The ball's color comes from `--tone`, set per cell from the decade.
- Digits are the 5×7 pixel digits: dim on sockets, white with a dark outline on lit balls so they read on every color.
- Bulbs chase in three phases with a stepped animation. The last ball is drawn again on top: it pops from 1.8× and a gold halo blinks around it.
- Colors come from `--board-cabinet`, `--board-trim`, `--board-panel`, `--board-halo`, `--bulb-on` and `--bulb-off`.
- `ball-art.ts` now exports `ballLayers(grid, faceRadius)` so the large ball and the board balls share the same lighting.

## Risks / Trade-offs

- **Speech voices differ by device:**
  - some TVs have no Spanish voice;
  - the utterance `lang` still lets the engine pick its best match;
  - with no speech synthesis at all, the display says the voice is not available.
- **Speech can lag behind fast auto-draw:**
  - with intervals of 3 s, a ball phrase plus a claim may overlap;
  - the queue keeps order and drops ball callouts older than the latest ball when it falls behind, so the voice never calls a stale ball after a newer one is shown.
- **Making winning cards public reveals their layout to every role:** acceptable, because they are shown on the TV anyway. Losing cards stay private.
- **Protocol version bump:** every open site is asked to reload once after deploy. This is the existing mechanism.
- **The board at 1920×1080 next to the drum:** `NumberBoard` sizes itself to the width. The column grid gives it about 55% of the width, so numbers stay readable from afar.
