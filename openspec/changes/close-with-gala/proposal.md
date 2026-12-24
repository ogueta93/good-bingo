# Proposal

## Why

Today the awards gala starts only as a side effect of "Close session": the host has no way to tell that the button starts the show, and no way to end a session quietly. Closing and celebrating should be two separate, explicit choices.

## What Changes

- The host gets two buttons to end the session:
  - **Close session**: closes the session for good, with no gala. The TV shows the closed session screen and players get the plain "session ended" notice.
  - **Awards gala**: closes the session and starts the gala on the TV. It is offered only when at least one game has finished, since the gala needs a finished game.
- Both are available, as now, only while no game is drawing or paused, and both ask for confirmation.
- The server gets a separate command for closing with the gala; the existing close command no longer draws a gala. **BREAKING** for the protocol (`PROTOCOL_VERSION` 11) and the journal (`JOURNAL_VERSION` 9; stored sessions from older versions are discarded on start-up, as before).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bingo/session-awards`: the gala is drawn only when the host closes the session with the gala.
- `bingo/game-session`: closing the session with the gala, which needs a finished game.
- `web/host-game-control`: the two close buttons.
- `web/awards-gala`: the display plays the gala when the session was closed with it.

## Impact

- Rust: `bingo-domain` (`Session::close` without gala, `Session::close_with_gala(random)`), `bingo-protocol` (`Command::CloseSessionWithGala`, version 11), `bingo-application` (command handling, recorded randomness only for the gala close, journal version 9); regenerated TypeScript types.
- Web: host commands and allowed actions (`closeSessionWithGala` only when `stats.gamesPlayed > 0`), the close panel in the host game section, es/en messages, sandbox.
- Stored data: older journals are discarded on start-up.
