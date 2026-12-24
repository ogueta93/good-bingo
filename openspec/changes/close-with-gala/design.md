# Design

## Context

`Command::CloseSession` closes the session and, through `Session::close(random)`, always draws the gala when a game has finished. The host UI has a single "Close session" panel in `GameSection.svelte`, gated by the `closeSession` host action.

## Goals / Non-Goals

**Goals:** two explicit host choices, plain close and close with gala; the gala only on the second.

**Non-Goals:** starting a gala after a plain close, replaying the gala from the host.

## Decisions

### A separate command
Add `Command::CloseSessionWithGala` next to `CloseSession` rather than a flag on `CloseSession`, so each command keeps one meaning. `Session::close()` closes with no gala and consumes no randomness; `Session::close_with_gala(random)` fails with `InvalidSessionState` when no game has finished, otherwise closes and draws the gala as today. Only the gala close runs with the recording random source.

### Versions
`PROTOCOL_VERSION` goes to 11 (new command). `JOURNAL_VERSION` goes to 9: a v8 `CloseSession` record carries random draws that the new plain close would not consume, so old journals cannot replay; the server already discards stored sessions with an older journal version on start-up.

### Host UI
A host action `closeSessionWithGala`, allowed in the same phases as `closeSession` and only when `stats.gamesPlayed > 0`. The close panel offers a gold, festive "Awards gala" button (when allowed) above the red "Close session" button, each with its own confirmation dialog. Reuse `Panel`, `Button` and `ConfirmDialog`.

## Risks / Trade-offs

- Sessions stored before this change are discarded on the next server start; acceptable, as in the previous change.

## Migration Plan

Deploy server and web together (protocol version check forces the reload).

## Open Questions

None.
