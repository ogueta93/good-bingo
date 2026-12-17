# Tasks

## 1. Workspace setup

- [x] 1.1 Create the root Cargo workspace (edition 2024) with `crates/bingo-domain` as a library crate depending only on `thiserror`; verify `cargo check --workspace` succeeds
- [x] 1.2 Define the domain module layout (values, card, series, pool, drum, claims, prizes, game, session, stats, events, errors, random) and verify `cargo check` succeeds

## 2. Value types

- [x] 2.1 Implement `BallNumber`, `Money`, `Percentage`, `CardId`, `SeriesId`, `PlayerId`, `GameNumber` and `DrawPosition` with validating constructors; verify `cargo check` succeeds
- [x] 2.2 Implement the 1–90 number bitset with set operations used by cards, drum and marks; verify `cargo check` succeeds

## 3. Cards and series

- [x] 3.1 Implement `Card` with 3×9 layout validation and `CardError` variants for every rule in the `bingo/cards` card structure requirement; verify `cargo check` succeeds
- [x] 3.2 Implement `CardOrigin` (pool with series, physical); verify `cargo check` succeeds
- [x] 3.3 Define the `RandomSource` port; verify `cargo check` succeeds
- [x] 3.4 Implement series generation (column counts, dealing, row layout with bounded retries) per design.md; verify `cargo check` succeeds

## 4. Card pool

- [x] 4.1 Implement `CardPool` as the session-wide card registry with card states (available, held, withdrawn, inactive physical), unique card ids and duplicate-card index; verify `cargo check` succeeds
- [x] 4.2 Implement pool generation from N series and adding series; verify `cargo check` succeeds
- [x] 4.3 Implement reservation of specific cards, quick pick of N cards, release of pool cards, and the 24-card limit per player; verify `cargo check` succeeds
- [x] 4.4 Implement physical card registration with uniqueness against held cards, withdrawal of matching available pool cards, exclusion from available listings, release to inactive, and reactivation of the same card id on re-registration; verify `cargo check` succeeds

## 5. Drum

- [x] 5.1 Implement `Drum` drawing without replacement through `RandomSource`, ordered history with draw positions, drawn lookup and drum empty error; verify `cargo check` succeeds

## 6. Marks, progress and claims

- [x] 6.1 Implement per-card marks restricted to drawn numbers on owned virtual cards; verify `cargo check` succeeds
- [x] 6.2 Implement line and bingo progress per card and per player (best card); verify `cargo check` succeeds
- [x] 6.3 Implement `WinProbabilityEstimator` (Monte Carlo over remaining balls through `RandomSource`, line and bingo per player, ties shared); verify `cargo check` succeeds
- [x] 6.4 Implement `ClaimBook`: player claims for virtual cards, host claims for physical cards, validity snapshot at submission, rejected claim recording, figure closed checks; verify `cargo check` succeeds
- [x] 6.5 Implement winner suggestion (earliest draw position) and host resolution with a non-empty subset of valid pending claims; verify `cargo check` succeeds

## 7. Prizes

- [x] 7.1 Implement per-game prize pool and percentage distribution with host rounding; verify `cargo check` succeeds
- [x] 7.2 Implement settlement: tie splitting, line leftovers and unclaimed line to bingo, bingo leftovers to host, total equals pool invariant; verify `cargo check` succeeds

## 8. Game and session aggregate

- [x] 8.1 Implement `Game` holding one game's configuration snapshot, participants, drum, marks and claims, with its lifecycle (card selection, drawing, paused, finished); verify `cargo check` succeeds
- [x] 8.2 Implement `Session` creation with configuration validation, player joining, configuration changes only during card selection, opening the next game with reservations carried over, and closing the session; verify `cargo check` succeeds
- [x] 8.3 Wire pool, drum, marks, claims, arbitration and settlement through `Session` commands returning domain events, rejecting operations not allowed in the current state; verify `cargo check` succeeds

## 9. Session statistics

- [x] 9.1 Implement `GameRecord` creation on game finish and the append-only `SessionLedger`; verify `cargo check` succeeds
- [x] 9.2 Implement card, player and session statistics and deterministic rankings as pure functions over the ledger; verify `cargo check` succeeds
- [x] 9.3 Run `cargo fmt --check` and `cargo clippy --workspace --all-targets -- -D warnings` with no warnings

## 10. Human review

- [x] 10.1 Present the implementation for human review and obtain approval before starting group 11

## 11. Tests (after human approval)

- [x] 11.1 Add a deterministic `RandomSource` test implementation and unit tests for value types and the bitset; verify `cargo test` passes
- [x] 11.2 Add unit tests for every `bingo/cards` scenario, including property tests (`proptest` as dev-dependency) that generated series always cover 1–90 once with valid cards; verify `cargo test` passes
- [x] 11.3 Add unit tests for every `bingo/draw` scenario; verify `cargo test` passes
- [x] 11.4 Add unit tests for every `bingo/claims` scenario, including the earlier-claim and same-ball suggestions and win probabilities with a deterministic source; verify `cargo test` passes
- [x] 11.5 Add unit tests for every `bingo/prizes` scenario, plus a property test that settlement always sums to the pool; verify `cargo test` passes
- [x] 11.6 Add unit tests for every `bingo/game-session` scenario; verify `cargo test` passes
- [x] 11.7 Add unit tests for every `bingo/session-stats` scenario; verify `cargo test` passes
- [x] 11.8 Add an integration test simulating a session of several games (create, reserve, register a physical card, draw, mark, claim, arbitrate, settle, keep and release cards between games, re-register a released physical card, check statistics); verify `cargo test --workspace` passes

## Workflow follow-up

- Merge `feature/bingo-domain-core` into `develop`, then `develop` into `main`.
- Archive the change with the OpenSpec archive workflow.
