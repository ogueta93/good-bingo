# Tasks

## 1. Domain: paper holdings

- [x] 1.1 Replace `CardOrigin::Physical` with `Paper`, add the paper flag to `CardState::Held` and remove `Withdrawn`; release rules by origin (pool → available, paper → inactive); verify `cargo check -p bingo-domain` succeeds
- [x] 1.2 Rewrite physical registration as a lookup (reuse an available pool card on paper, create a paper card, reactivate an inactive paper card, reject a held card with the new `CardHeld` error); verify `cargo check` succeeds
- [x] 1.3 Carry the paper flag into `PlayedCard` and base marking, host-only claims and claim validity on it; verify `cargo check` succeeds

## 2. Domain: players

- [x] 2.1 Add the `PlayerName` value (trimmed, 1–20 characters) and case-insensitive uniqueness among players who have not left, used by `join` and a new `rename`; verify `cargo check` succeeds
- [x] 2.2 Add player status (active, resting, left) with `set_resting`, `release_all` for resting players and `leave`; make `ensure_player` reject players who left and make `start_drawing` skip resting players' cards; verify `cargo check` succeeds
- [x] 2.3 Add the new domain events and errors (name taken, invalid name, player not resting, card held, invalid winner); verify `cargo check` succeeds

## 3. Domain: late cards and corrections

- [x] 3.1 Add `Game::add_card` for paused and finished games, raising the prize pool and recomputing the settlement of a finished game; route `register_physical` by game phase; verify `cargo check` succeeds
- [x] 3.2 Add `Session::correct_winners` with the winner checks and settlement recomputation, `SessionLedger::replace_last` and the `GameCorrected` event; verify `cargo check` succeeds
- [x] 3.3 Expose player names and the left flag in player statistics queries; verify `cargo check` succeeds

## 4. Protocol

- [x] 4.1 Add the commands `AddPlayer`, `RenamePlayer`, `SetResting`, `RemovePlayer`, `ReleaseRestingCards`, `GenerateLinkCode` and `CorrectWinners`, and rename `ReleasePhysicalCard` to `ReleasePaperCard`; add `linkCode` to `JoinRequest`; verify `cargo check` succeeds
- [x] 4.2 Add the view fields (`resting`, `linked`, `paper`, stats `nickname` and `left`, host `linkCodes`), the new events and the new error codes; regenerate the TypeScript types; verify the export binary runs

## 5. Application

- [x] 5.1 Move name rules to the domain, add `LinkCode` and `CodeGenerator::link_code`, and add the journal records `GenerateLinkCode` and the `Linked` join role; raise `JOURNAL_VERSION` to 2; verify `cargo check` succeeds
- [x] 5.2 Implement role rules for the new commands (host for any player, player for itself only) and dispatch them to the domain; verify `cargo check` succeeds
- [x] 5.3 Implement joining with a link code (single use, replaced on regeneration, invalid code error) and revocation of every token and code of a player who leaves; verify `cargo check` succeeds
- [x] 5.4 Map the new domain events to notices with their audiences, request a resync after `GameCorrected` and `PlayerLeft`, and update the view projections; verify `cargo check` succeeds

## 6. Server

- [x] 6.1 Accept `linkCode` on the join endpoint and implement the server's `link_code` generator; verify `cargo check` succeeds
- [x] 6.2 Discard and log stored sessions whose journal version is older than the current one at startup; verify `cargo check` succeeds
- [x] 6.3 Run `cargo fmt --check` and `cargo clippy --workspace --all-targets -- -D warnings`, and start the server locally to confirm it boots

## 7. Human review

- [x] 7.1 Present the implementation for human review and obtain approval before starting group 8

## 8. Tests (after human approval)

- [x] 8.1 Update the existing domain, application and server tests to the paper holding model and the new protocol; verify `cargo test --workspace` passes
- [x] 8.2 Add domain tests for every `bingo/players` scenario and the modified `bingo/cards`, `bingo/claims`, `bingo/game-session` scenarios; verify `cargo test` passes
- [x] 8.3 Add domain tests for every `bingo/game-corrections` scenario and the modified `bingo/prizes` and `bingo/session-stats` scenarios; verify `cargo test` passes
- [x] 8.4 Add application tests for link codes, role rules of the new commands, revocation on leave, notices, resync and journal replay with the new commands (extend the random command property test); verify `cargo test` passes
- [x] 8.5 Add server tests for joining with a link code, a leaving player's disconnection, discarding old journal versions, and an end-to-end game with a paper player added late and a corrected finished game; verify `cargo test --workspace` passes

## Workflow follow-up

- Merge `feature/player-management` into `develop`, then `develop` into `main`.
- Archive the change with the OpenSpec archive workflow.
