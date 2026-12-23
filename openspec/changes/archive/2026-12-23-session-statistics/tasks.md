# Tasks

## 1. Domain statistics (Rust)

- [x] 1.1 Add `line_balls` / `bingo_balls` to `GameRecord`, computed in `of_finished` from the winning cards and the draw history with `figure_complete`. Verify: `cargo build` and existing domain code compile; a corrected game rebuilds its record with the new counts.
- [x] 1.2 Add `game_highlights()` to `SessionLedger`: biggest and average pool, fastest and slowest game (ties to the earlier game), average line and bingo balls in tenths. Verify: `cargo build`.
- [x] 1.3 Add `number_frequencies()` (90 counts over finished games). Verify: `cargo build`.
- [x] 1.4 Add `player_highlights(player)` (biggest prize grouped by game and figure, best card, competition ranking position) and `figure_leaders()` (ties to amount won, then lowest player id). Verify: `cargo build`.

## 2. Protocol and views

- [x] 2.1 Extend `StatsView` and `PlayerStatsView` in `bingo-protocol` with the fields listed in design.md, and fill them in `bingo-application/src/views.rs`. Verify: `cargo build` and `cargo clippy` are clean.
- [x] 2.2 Regenerate the TypeScript protocol types and update the web places that build a `StatsView` by hand (sandbox world, test support fakes). Verify: generated files changed only through the generator; `npm run check` passes.

## 3. Web statistics building blocks

- [x] 3.1 Add `web/src/domain/session-stats.ts`: podium, lucky card, most and least drawn numbers, figure leaders with names, balls in tenths formatted with one decimal. Verify: `npm run check`.
- [x] 3.2 Add reusable stat components (stat tile, ranked list, number chips) under `web/src/ui/components/stats/`, reusing `Panel`, `PositionBadge`, `Ball`/`PixelNumber` and `formatMoney` where they fit. Verify: `npm run check`.
- [x] 3.3 Add the new messages in `es` and `en`. Verify: `npm run i18n` and `npm run check` pass.

## 4. Screens

- [x] 4.1 Display: the players panel alternates every 10 s with a `SessionStatsBoard` once a game has finished (games, total prizes, podium, fastest and slowest games, line and bingo leaders, 5 most and 5 least drawn numbers); cross-fade off with reduced motion; never the host share. Verify: sandbox `stats-display-rotation` on the TV size, list → stats → list.
- [x] 4.2 Host: extend the results with game highlights, the full player ranking (games, cards, spent, won, balance, lines, bingos), the top 5 cards and the 5 most and least drawn numbers; "no results yet" before the first game. Verify: sandbox `stats-results` with role host.
- [x] 4.3 Player: add the "you", "the session" and "other players" sections to the results tab, leaving out anything not won. Verify: sandbox `stats-results` and `stats-results-nothing-won` with role player.
- [x] 4.4 Sandbox: add a `stats` override to the sandbox world and the three scenarios. Verify: the scenarios open from the sandbox picker.
- [x] 4.5 Rebuild and republish the Cloudflare tunnel build. Verify: the tunnel serves the new bundle.

## 5. Tests (only after the user approves the implementation)

- [x] 5.1 Rust domain tests in `stats/tests.rs`: ball counts (claimed and corrected winners, no line winner), game highlights and ties, number frequencies and ordering, player highlights (grouped prize, best card ties, shared positions, nothing won), figure leaders and ties.
- [x] 5.2 Rust application/protocol tests: `StatsView` fields in snapshots and after a correction; replay reproduces them.
- [x] 5.3 Web tests: `session-stats.ts` helpers; display rotation with fake timers (no rotation before the first game, 10 s alternation, no host share); host results sections; player results sections, including a player who won nothing and a correction.
- [x] 5.4 Run `cargo test`, `cargo clippy`, `npm test`, `npm run check` and `openspec validate session-statistics`, and fix any failures. Verify: all green.

## Workflow follow-up

- After approval: commit on `feature/session-statistics`, merge into `develop`, archive the change, then merge `develop` into `main` when the user says so.
