# Proposal

## Why

The server already keeps a record of every finished game of the session, but the screens show little of it: the host sees totals and a spending table, the player sees only their own balance and the TV shows nothing. Showing richer session statistics at the end of each game, and on the TV between games, gives the evening a running story and makes the wait during card selection more lively.

## What Changes

- The session statistics gain new figures derived from the finished games of the session (no history across sessions):
  - per game: balls drawn when the line and when the bingo were won;
  - session: biggest pool and average pool per game, fastest and slowest game, average balls needed for the line and for the bingo, how often each number was drawn;
  - per player: biggest single prize and best card (the card that won them most);
  - ranking position of each player by amount won.
- **TV (display)**: while card selection is open and at least one game has finished, the right-hand box that lists the players with their cards and payment state alternates every 10 s with a statistics box: games played and total paid in prizes, the podium of the 3 players who won most, the fastest and slowest games, who has the most lines and the most bingos, and the 5 most and 5 least drawn numbers.
- **Player (Results)**: besides the current balance, the player sees their lines and bingos won, biggest prize, best card and position in the ranking; the session's games, total paid in prizes and most drawn number; and the other relevant players: top 3 by winnings and who has the most lines and the most bingos.
- **Host (Results)**: besides the current totals, the host sees the biggest and average pool, the fastest and slowest game, the average balls for line and bingo, the full player ranking with games, cards, spent, won, balance, lines and bingos, the 5 most awarded cards, and the 5 most and 5 least drawn numbers.
- Out of scope: wrong claims and humorous awards (a later change), statistics across sessions.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bingo/session-stats`: new game, session, player and number statistics derived from the game records.
- `web/display-screen`: the player list during card selection alternates with a statistics box.
- `web/host-game-control`: the host results show the extended session statistics.
- `web/player-game`: the player results show the player's own statistics, session highlights and relevant players.

## Impact

- Rust: `bingo-domain` statistics (`stats.rs`), `bingo-application` views, `bingo-protocol` `StatsView` and related views; generated TypeScript protocol types.
- Web: display invitation view (player box), host results section, player results tab, shared statistic components, localization messages (es/en), dev sandbox scenario with finished games.
- No change to stored data: game records are rebuilt from the command journal, and the new figures are derived from them.
