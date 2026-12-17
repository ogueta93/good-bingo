# Design

## Context

The repository has no code yet. AGENTS.md sets Rust for the backend, SOLID and hexagonal architecture, and minimal comments. This change creates only the innermost hexagon: the domain. Application services, adapters (WebSocket, persistence, card recognition) and the frontend will consume it in later changes. See proposal.md for motivation and the specs for the required behavior.

## Goals / Non-Goals

**Goals:**
- A domain crate with zero I/O and no framework dependencies, usable from any future adapter.
- Invalid states unrepresentable through validated value types.
- Deterministic behavior given a randomness source, so games are reproducible in tests.

**Non-Goals:**
- Authentication or authorization of host vs players (application layer concern; the domain only exposes host operations and player operations separately and checks card ownership).
- Persistence, serialization formats, protocol messages, clocks or timeouts.
- Deciding when probabilities are recomputed or pushed to clients (application layer concern; the domain only offers the estimation).

## Decisions

### Workspace layout
A Cargo workspace at the repository root with `crates/bingo-domain`. Later changes add `crates/bingo-application`, adapter crates and the server binary. Crate boundaries enforce the hexagonal dependency rule at compile time: the domain crate cannot depend on adapters because they are separate crates that depend on it.
- Alternative: a single crate with modules. Rejected because module boundaries do not prevent infrastructure imports in the domain.

### Edition and dependencies
Rust edition 2024 on stable. The only runtime dependency is `thiserror` for error types. No `rand` in the domain.

### Randomness as a domain port
The domain defines a `RandomSource` trait (pick an index below an upper bound). Ball drawing and series generation use only this trait. Production adapters will implement it with an OS-backed CSPRNG; tests use a deterministic implementation.
- Alternative: depend on `rand::RngCore`. Rejected to keep the domain free of external crates and to make the port explicit and minimal (Interface Segregation).

### Session aggregate
`Session` is the aggregate root and the only entry point for state changes: configuration, players, card pool, reservations, physical cards, the current game (draw, marks, claims, arbitration, settlement) and the archive of finished games. It enforces lifecycle rules in one place. Each command returns `Result<_, SessionError>` and the domain events it produced (e.g. `BallDrawn`, `ClaimSubmitted`, `FigureResolved`, `GameFinished`), so the future application layer can broadcast changes without diffing state.
- Alternative: separate aggregates for session, pool and game. Rejected because reservations, claim validity and settlement must be consistent with card ownership in the same transaction; splitting would require cross-aggregate consistency for no benefit at this scale.

Internal collaborators keep `Session` thin (Single Responsibility):
- `CardPool`: session-wide card registry, holder per card, card state (available, held, withdrawn, inactive physical) and duplicate index. Cards are never removed, which preserves identity and history after release.
- `Game`: one game's state (configuration snapshot, participants, drum, marks, claims). A new `Game` is created for each game; only the pool's holders carry over.
- `Drum`: remaining balls and history.
- `ClaimBook`: claims, validity, suggestions.
- `PrizeCalculator`: pure settlement function.
- `SessionLedger`: append-only list of `GameRecord`s. Statistics and rankings are pure functions computed from the ledger on demand.

### Statistics derived, not accumulated
Card, player and session statistics are computed from the immutable `GameRecord`s instead of being kept as running counters.
- Alternative: incremental counters updated at settlement. Rejected because they duplicate state that can drift from the records; a session has at most tens of games, so recomputation is cheap.

### Physical card identity on re-registration
The duplicate index maps a card's number set to its `CardId` for the whole session. Re-registering an inactive physical card's numbers reactivates the existing `CardId`, so its history and statistics continue.

### Value types
Newtypes with validating constructors: `BallNumber` (1–90), `Money` (u64 cents), `Percentage` (0–100), `CardId`, `SeriesId`, `PlayerId`, `DrawPosition`. `Card` is constructed only through validation of the 3×9 layout. `CardOrigin` is `Pool { series }` or `Physical`.

### Number sets as bitsets
Drawn numbers, card numbers and marks are represented as 128-bit bitsets over 1–90. Completion checks (row drawn, row marked, card complete) become bitwise operations, and duplicate-card detection uses the card's bitset as the key of a hash index.

### Series generation algorithm
1. Assign column counts per card: each card gets one number per column (54 numbers), then the remaining 36 numbers are distributed randomly so each card reaches 15 and no column exceeds 3 per card, respecting column sizes (9, 10×7, 11).
2. Shuffle each column's numbers and deal them to cards according to the counts; sort each card's column.
3. Lay out each card's columns into 3 rows with exactly 5 numbers per row via randomized backtracking (columns with 3 numbers fill every row first).
Steps retry with a bounded number of attempts on dead ends. All randomness comes from `RandomSource`.
- Alternative: generate random cards and assemble series by search. Rejected as much slower and harder to guarantee termination.

### Win probability by Monte Carlo simulation
`WinProbabilityEstimator` is a domain service that shuffles the remaining balls N times (default 10,000) through `RandomSource`. For each simulated order it computes every card's completion position: bingo is the latest position among its missing numbers, line is the earliest row whose missing numbers are all drawn. The cards with the earliest completion win that simulation, with ties sharing one win equally among their players. Each player's probability is their share of wins.
- Per simulation the work is one position lookup per missing number, so 200 cards × 10,000 simulations stays in the order of milliseconds.
- Precision is about ±1 percentage point, enough for display.
- Alternative: exact combinatorial computation. Rejected because the first-to-complete event across many cards has no tractable closed form.
- The estimate assumes every completed figure is claimed immediately; distracted players are out of scope by design.
- Progress per card (completion percentage) is kept as a separate, cheap calculation for the player view.

### Claims snapshot validity at submission
Marks can change after a claim, so validity is computed and stored when the claim is submitted, together with its `DrawPosition`. Arbitration only reads stored claims. Invalid claims are kept as rejected for transparency on the host screen.

### Winner suggestion
Suggested winners are the valid pending claims of the figure with the minimum draw position. The host may confirm the suggestion or choose any non-empty subset of valid pending claims.

### Settlement order of operations
1. Line prize = floor(pool × line%), bingo prize = floor(pool × bingo%), host = pool − both.
2. If the line was resolved: split it; leftover cents go to the bingo prize. Otherwise the whole line prize goes to the bingo prize.
3. Split the bingo prize; leftover cents go to the host.
An invariant check asserts that the total paid equals the pool.

### Errors
`CardError` for card construction and `SessionError` for aggregate operations, both `thiserror` enums with one variant per rejection named in the specs (invalid row, card unavailable, selection closed, game paused, figure closed, etc.).

## Risks / Trade-offs

- [Series generation backtracking hits pathological dead ends] → bounded retries restart from step 1; property tests run thousands of seeds to catch failures.
- [Duplicate cards across series are astronomically rare but possible] → the pool rejects and regenerates any series containing a card already in the session.
- [Single aggregate grows large as features are added] → collaborators hold the logic; `Session` only orchestrates and enforces lifecycle.
- [Host-only operations are not authenticated in the domain] → the application layer must check that host commands come from the host session.

## Migration Plan

Not applicable: first code in the repository.
