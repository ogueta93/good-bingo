# Tasks

## 1. Domain

- [x] 1.1 Move the nickname rules from `domain/host-inputs.ts` to a shared `domain/nickname.ts` and update the host imports; verify `npm run check`
- [x] 1.2 Add `domain/player-controls.ts` with:
  - `allowedPlayerActions(view)`, applying the phase, resting and the 24-card limit;
  - `quickPickMax(view)`;
  - the amount owed (zero when resting);
  - `isTakingPart(view)`.

  Verify `npm run check`.
- [x] 1.3 Add `domain/card-filters.ts` with `browseCards(cards, filters)`:
  - favourites filter and score;
  - the even, odd and last-digit order scores;
  - the series filter;
  - ties keep card order.

  Verify `npm run check`.
- [x] 1.4 Add `domain/marking.ts` with `markingPlan(view, card, number)`: mark or unmark across the player's digital cards, and `notDrawn` for undrawn numbers. Verify `npm run check`.
- [x] 1.5 Add `domain/claim-outcomes.ts`: per-card claim states and the announcement of the last resolved figure. Verify `npm run check`.

## 2. Application

- [x] 2.1 Add `PlayerCommands`:
  - `quickPick` and `reserve`, checked against the limits;
  - `release`, `claim` and `setResting`;
  - `toggle(plan)`, sending the marks in parallel;
  - `rename`, checked with the nickname rules;
  - `leaveSession`.

  Register it in the services like `hostCommands`. Verify `npm run check`.
- [x] 2.2 Add `SessionConnection.leaveSession(command)` with the `leaving` flag, so a revocation or the acknowledgement while leaving ends as `left` and forgets the access. Verify `npm run check`.

## 3. Shared components

- [x] 3.1 Give `CardGrid` an optional `onnumber` callback:
  - numbers become buttons with value and mark in their names and `aria-pressed`;
  - a roving tab index with arrow keys;
  - cells at least 44 px tall that fill the width.

  Verify the host screens still render their cards unchanged.
- [x] 3.2 Split the host `Settlement` into a context-free `SettlementPanel` that can highlight one player's prizes, and use it on the host results. Verify the host results look the same.
- [x] 3.3 Add `spinning` to the large `Drum` (the spin strip at 3× `--px` in the drum's box) and a `spinOnNewBall` helper. Use them on the host game section for both drum sizes. Verify in `npm run dev` with reduced motion on and off.
- [x] 3.4 Add the Spanish and English messages for the player screen. Verify `npm run check`.

## 4. Player screen

- [x] 4.1 Add `PlayerScreen` with the player context (`view`, `commands`, `can`), the Game, Results and Me tabs kept in the route, and the routing from `RoleScreen`. The display keeps its placeholder. Verify the tab switching and the reload.
- [x] 4.2 Game tab during card selection:
  - HUD counters for cards and amount owed with the coin;
  - quick pick with its count;
  - the player's cards with release after confirming, and the paper label;
  - the limit message;
  - the resting notice.

  Verify against the real server.
- [x] 4.3 Card catalogue view:
  - the favourites picker over 1–90;
  - even, odd and last-digit order;
  - the series filter;
  - the match count, scores on each card and clearing;
  - pages of 20 with "show more";
  - reserve buttons with busy and error states;
  - the list following cards taken or released by others.

  Verify with two players choosing at once.
- [x] 4.4 Game tab during the drawing:
  - small or large drum with the spin, and the last ball entrance;
  - balls and pool counters;
  - the paused notice and the "not taking part" notice;
  - markable cards with the "not drawn yet" message;
  - claim footers with busy states and claim badges;
  - the collapsible board;
  - the card jump list above 4 cards.

  Verify a full game against the real server.
- [x] 4.5 `FigureBanner` with the player's own win or the winners' names, and the switch to results when the game finishes. Verify line and bingo resolutions, including a rejected claim and a valid but late claim.
- [x] 4.6 Results tab: the shared `SettlementPanel` with the player's prizes highlighted, and their session balance. It follows corrections. Verify a host correction updates it live.
- [x] 4.7 Me tab:
  - rename with errors;
  - rest and stop resting, only during card selection;
  - "leave on this device" and "leave the session" as separate actions with their confirmations, the latter only between games.

  Verify that leaving releases the cards and returns to the entry screen without the "access no longer valid" notice.

## 5. Checks and documentation

- [x] 5.1 Check the player screen at 360×640, 640×360, 768×1024 and 1920×1080 in both looks:
  - card numbers at least 36×44 px;
  - other targets 44 px;
  - no horizontal scrolling;
  - keyboard use across cards;
  - visible focus and text growth.

  Verify `npm run check` and `npm run build` with and without the kit.
- [x] 5.2 Rewrite the Purpose of `openspec/specs/web/appearance/spec.md` for the kit-first look, and add a short "Player screen" section to the README. Verify `openspec validate --specs`.

## 6. Human review

- [x] 6.1 Present the player screen for review, in both looks, on a phone and a large screen
- [x] 6.2 Apply the requested changes after review

## 7. Tests (after human approval)

- [x] 7.1 Domain tests:
  - player controls by phase, resting and limit;
  - card filters and ordering, ties included;
  - marking plans for shared and undrawn numbers;
  - claim outcomes and announcements;
  - shared nickname rules.

  Verify `npm test` passes.
- [x] 7.2 Application tests:
  - `PlayerCommands` input checks and the parallel marks, including a partial failure;
  - `SessionConnection.leaveSession`, with the revocation arriving before and after the acknowledgement.

  Verify `npm test` passes.
- [x] 7.3 UI tests:
  - the player screen in each phase;
  - quick pick and reserve;
  - marking across cards;
  - claims and their badges;
  - the figure banner;
  - results with a highlight;
  - rename, rest and both leave actions;
  - keyboard movement on `CardGrid`;
  - the large drum spin in both looks.

  Update the host tests touched by `SettlementPanel` and the drum. Verify `npm test` and `npm run check` pass.

## Workflow follow-up

- After approval and green tests: commit on `feature/player-screen`, merge into `develop` and then `main`, and archive the change with spec sync.
