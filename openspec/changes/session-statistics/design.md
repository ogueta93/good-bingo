# Design

## Context

- `bingo-domain/src/stats.rs` keeps a `SessionLedger` of `GameRecord`s (one per finished game, replaced on correction) and derives card stats, player stats, session totals and rankings from them.
- `bingo-application/src/views.rs` turns the ledger into `StatsView` (games, pools, prizes, host share, card ranking, player ranking). `StatsView` is part of `PublicView`, so every role receives it in snapshots and in the `GameFinished` / correction events; the web keeps it in session state.
- Sessions are restored by replaying the command journal, so records are rebuilt on restart and nothing derived from them is stored.
- `GameRecord` holds the draw history and `(CardId, PlayerId)` pairs, but not the card layouts, so it cannot tell when a card completed a figure.
- Web today: host `SessionTotals.svelte` (totals + per-player table), player `ResultsTab.svelte` (own balance from `playerRanking`), display `InviteView.svelte` (join panel + players panel). Shared pieces exist: `Panel`, `StatStrip`, `PositionBadge`, `PixelIcon`, `HudCounter`, `formatMoney`.

## Goals / Non-Goals

**Goals:**
- Every new figure is computed once, in the domain, from the game records; the web only lays it out.
- The same `StatsView` serves the three roles; each screen picks what it shows.

**Non-Goals:**
- Wrong claims, humour awards, history across sessions.
- Live statistics of the game being drawn (the spec keeps "only finished games").

## Decisions

### Ball counts are stored in the record, computed when the record is made
`GameRecord::of_finished` receives the whole `Game`, so it can compute, for each figure, the earliest draw position at which any of that figure's winning cards was complete. To do that it walks the draw history once, building the drawn number set, and checks the winning cards with the existing `figure_complete`. The result goes in two new fields, `line_balls: Option<u32>` and `bingo_balls: u32`.
- Because corrections replace the record from the corrected game, the counts follow corrected winners for free.
- Alternative: use the accepted claim positions. Rejected: corrected winners may have no claim, and a claim can come several balls after the card was complete.
- Alternative: keep card layouts in the record. Rejected: more data for one derived number.

### Highlights are pure functions of the ledger
New `SessionLedger` methods:
- `game_highlights()`: biggest and average pool, fastest and slowest game (`(GameNumber, u32)`, ties to the earlier game), average line and bingo balls. Averages are kept as tenths of a ball (`u32`) so the view stays integer and the web formats one decimal.
- `number_frequencies()`: `[u32; 90]` counts, plus helpers for the most and least drawn numbers ordered by count, then number.
- `player_highlights(player)`: biggest prize (payouts grouped by game and figure, summed), best card (amount by card, ties to the lowest card) and ranking position (competition ranking: 1, 1, 3).
- `figure_leaders()`: most lines and most bingos, ties to amount won, then the lowest player id (players get ids in join order).

### `StatsView` grows; existing fields stay
- Added to `StatsView`: `biggestPoolCents`, `averagePoolCents`, `fastestGame` / `slowestGame` (`{ game, balls } | null`), `averageLineBallsTenths` / `averageBingoBallsTenths` (`number | null`), `numberDraws` (90 counts, index = number − 1), `lineLeader` / `bingoLeader` (`{ player, count } | null`).
- Added to `PlayerStatsView`: `position`, `biggestPrizeCents` (`number | null`), `bestCard` (`{ card, wonCents } | null`).
- `playerRanking` (already by amount won) and `cardRanking` (already by prizes) keep their order: the podium, top 3, lucky card and top 5 cards are their first entries.
- Most and least drawn numbers are sliced on the web from `numberDraws` (top 5 / bottom 5 for the host, top 1 / bottom 1 elsewhere) with one shared domain helper, so the protocol carries the data once.
- Alternative: a separate stats view per role. Rejected: the figures are not secret within a session (the ranking is already public), and one view keeps snapshots and events simple. The host share stays out of the display UI by choice, not by filtering.

### Web: one statistics vocabulary, three layouts
- `web/src/domain/session-stats.ts`: helpers over `StatsView` (most/least drawn, podium, lucky card, formatting balls in tenths, leaders with names).
- Reusable components in `ui/components/stats/`: a stat tile (label + value + optional caption), a ranked list (position badge, name, value), and a number chip list (ball + count). Host, player and display compose them; the display uses its larger neon sizing through the same components.
- Display: `InviteView` swaps the players panel content between the list and a `SessionStatsPanel` with a 10 s timer (`setInterval` in a small runes helper, cleared on destroy). It alternates only when `stats.gamesPlayed > 0`. The swap uses a cross-fade, off with reduced motion. The panel keeps its size so the layout never jumps.
- Host: `SessionTotals.svelte` grows into sections (session, games, players, cards, numbers) inside the existing results section; the player table gains games, cards, lines and bingos columns.
- Player: `ResultsTab.svelte` adds three sections (you, the session, other players) under the current balance.
- New messages in `es` and `en`.

### Sandbox
A `stats` override in the sandbox world, plus scenarios: `stats-display-rotation` (card selection after two games), `stats-host-results` and `stats-player-results`.

## Risks / Trade-offs

- [Session-state handlers rebuild `playerRanking` on rename and leave] → They spread each entry, so the new fields survive; check them when adding fields.
- [`numberDraws` adds 90 integers to every snapshot and finished event] → A few hundred bytes. Acceptable.
- [Recomputing all stats on every view build] → Ledgers hold a handful of games, and views are built per broadcast. Same cost model as today.
- [The display box gets crowded on small TVs] → The statistics panel uses container queries like the players list and drops captions before values. Checked on the sandbox at the minimum TV size.

## Migration Plan

No data migration: records are rebuilt from the journal on restart and get the new fields when the server replays them. The web and server ship together (generated protocol types).
