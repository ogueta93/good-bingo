# Proposal

## Why

Every other part of good-bingo (host screen, player app, real-time protocol, physical card recognition) depends on a correct, authoritative implementation of the Spanish 90-ball bingo rules. Building this pure domain first gives the rest of the system a stable core to plug into through ports, following the project's hexagonal architecture.

## What Changes

- Introduce a Cargo workspace with a pure Rust domain crate (no I/O, no framework dependencies).
- Model 90-ball bingo cards (3×9 grid, 15 numbers, 5 per row, fixed column ranges) with validation that makes invalid cards unrepresentable.
- Model a game session that hosts a sequence of games sharing one card pool, players and configuration.
- Generate valid series of 6 cards covering 1–90 exactly once, and build the session's card pool from a host-chosen number of series.
- Let players reserve between 1 and 24 cards; reservations persist between games until the player releases them. Released pool cards become available to others.
- Register physical (paper) cards entered by the host, rejecting duplicates of cards held by other players and keeping them out of the pool. Released physical cards become inactive until the host registers them again.
- Draw balls 1–90 without replacement through a randomness port, keeping the ordered draw history.
- Track manual marks per card, and compute real-time line/bingo progress per player.
- Handle line/bingo claims: a claim records the ball at which it was made, is valid only if the figure is complete with drawn and marked numbers, and the host arbitrates which valid claims win.
- Compute each game's prize pool and its distribution (line %, bingo %, host share), splitting ties equally, moving line leftovers and unclaimed line prizes into the bingo prize, and giving bingo leftovers to the host.
- Record every finished game and derive card, player and session statistics and rankings (e.g. most awarded card), preserved even for released cards.

## Capabilities

### New Capabilities

- `bingo/cards`: card structure and validation, series generation, session card pool, reservation, release and physical card registration.
- `bingo/draw`: ball drawing without replacement and draw history.
- `bingo/claims`: manual marking, line/bingo progress, claim submission and host arbitration.
- `bingo/prizes`: per-game prize pool, distribution percentages, tie splitting and leftover handling.
- `bingo/game-session`: session configuration, players, and the lifecycle of the session and its games.
- `bingo/session-stats`: game records and card, player and session statistics and rankings.

### Modified Capabilities

None.

## Impact

- New Cargo workspace at the repository root and a new `bingo-domain` crate.
- Only `thiserror` as runtime dependency of the domain. No network, persistence or UI code in this change.
- Physical card recognition (photo), networking, persistence and the frontend are out of scope and will be separate changes that consume this domain.
