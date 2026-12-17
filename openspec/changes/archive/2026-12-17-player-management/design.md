# Design

## Context

See proposal.md for motivation. Relevant current state:

- **Domain players.** `Session::join(name)` only stores a name. Nickname uniqueness lives in `SessionService` (`nicknames` map), because players only appear through device joins.
- **Domain cards.** `CardPool` stores each card with a `CardOrigin` (`Pool { series }` or `Physical`) and a `CardState` (`Available`, `Held`, `Withdrawn`, `Inactive`).
  - `register_physical` creates a separate `Physical` card and withdraws a matching available pool card.
  - `Game` decides "host-only claim, no marks" from `origin.is_physical()`.
- **Domain games.** `Game::start` fixes the participating cards and the prize pool. The line winners are kept, and the settlement is computed in `finish` when the bingo is resolved.
  - `Session::resolve` appends the `GameRecord` to the `SessionLedger` at that point.
  - Stats are derived from the ledger records.
- **Application.** `SessionService` checks roles, records every accepted command in the journal with its recorded randomness, and maps domain events to role-filtered notices.
  - Host code regeneration already revokes tokens and closes connections through `Applied::revoked`.

## Goals / Non-Goals

**Goals:**
- All new game rules (player status, names, paper holdings, late cards, corrections) live in the domain and keep it deterministic, so journal replay keeps working.
- Application and server only add access rules, link codes, notices and wiring, reusing existing mechanisms (revocation, resync, journal).

**Non-Goals:**
- Photo recognition and the registration UI (frontend change).
- Previewing a registration before confirming it. The command answers with the outcome or a "card held" error, which is enough for the host to ask for another card.
- Correcting games older than the last finished one.

## Decisions

### Paper is a holding, not a card kind
Each pool entry stores whether its current holding is on paper, so `CardState::Held(player)` keeps its shape. `CardOrigin` becomes `Pool { series }` or `Paper`. Each origin keeps its own release rules:
- a released pool card becomes `Available`;
- a released paper card becomes `Inactive`.

`Game` copies the paper flag into `PlayedCard`. Marking, host-only claims and claim validity check `played.paper` instead of the origin.

Registration looks the card up by its number set in the existing index:
- an `Available` pool card is held on paper with the same id;
- no match creates a new `Paper` card;
- an `Inactive` paper card is reactivated with the same id;
- a `Held` card is rejected with the new `CardHeld` error.

The `Withdrawn` state is removed, because no card can reach it anymore.

- **Alternative:** keep `Physical` cards and link them to the matching pool card. Rejected: it creates two identities for the same numbers, which splits statistics and duplicates checks.

### Player status in the domain
`Player` gains `status: Active | Resting | Left`. Name rules move into the domain as a `PlayerName` value (trimmed, 1–20 characters) with case-insensitive uniqueness among players who have not left. `Session::join` validates the name, and the application's `nicknames` map is removed.

New domain commands:
- `rename(player, name)`, allowed while the session is open;
- `set_resting(player, bool)`, only during card selection;
- `release_all(player)`, which requires the player to be resting;
- `leave(player)`, allowed when no game is in play; it releases every card with the normal rules and sets `Left`.

`ensure_player` rejects players who left, so every other command treats them as unknown. `start_drawing` skips cards held by resting players. Stats keep every player id, so the stats views add the name and a `left` flag.

- **Alternative:** remove left players from the map. Rejected: stats and records reference their ids and names.

### Late cards and corrections inside `Game`
`Game::add_card(played)` is allowed in two phases:
- **`Paused`:** the card is inserted and `prize_pool += price`. Progress, claims and probabilities already compute from the drum's drawn set, so a late card sees every ball without extra work.
- **`Finished`:** the card is inserted, the pool grows and the settlement is recomputed with the stored winners.

`Session::register_physical` branches on the phase:
- `CardSelection`: hold the card only;
- `Paused` or `Finished`: hold it and add it to the game;
- `Drawing`: `GameNotPaused`.

`Session::correct_winners(line: &[CardId], bingo: &[CardId])` requires a `Finished` game. Each card must be in the game and have the figure complete with the drawn balls, otherwise it fails with `InvalidWinner`. Bingo needs at least one winner. It replaces the winners and recomputes the settlement through the existing `prizes::settle`.

After any change to a finished game, `SessionLedger::replace_last(record)` swaps the last record. A game is correctable only while it is the current game, so the record to replace is always the last one. Both operations emit `GameCorrected { game, settlement }`.

- **Alternative:** store adjustments as separate ledger entries. Rejected: stats would need to merge entries, and the spec asks for a single corrected record.

### Settlement amounts follow the final pool
Line amounts are already computed in `finish` from the pool at that moment, so cards added while paused after the line was resolved are included automatically. No change is needed beyond `add_card`.

### Link codes in the application
`SessionService` keeps `link_codes: HashMap<PlayerId, LinkCode>`. A `LinkCode` is 8 characters from `CODE_ALPHABET` and is redacted in `Debug`.
- `GenerateLinkCode { player }` is a host command and records `RecordedCommand::GenerateLinkCode { token, player, code }`, so replay restores pending codes. The code comes from the `CodeGenerator` port, which gains `link_code()`.
- Joining with a link code is a new `RecordedRole::Linked { player, code }`. It binds the new token to that player and deletes the code.
- When a player leaves, `Applied::revoked` lists all of their tokens and their code is deleted. The actor already closes revoked connections and updates the registry.

`JoinRequest` gains `linkCode?`. A wrong or used code yields `InvalidCode`, like the other codes.

### Commands and roles
These protocol commands carry a `player` field and are accepted from a host for any player, or from a player for itself:
- `RenamePlayer { player, nickname }`
- `SetResting { player, resting }`
- `RemovePlayer { player }`

The leave operation is `RemovePlayer` targeting the sender's own player. The application compares the field with the sender's role.

Host-only commands:
- `AddPlayer { nickname }`
- `ReleaseRestingCards { player }`
- `GenerateLinkCode { player }`
- `CorrectWinners { line, bingo }`

`ReleasePhysicalCard` is renamed `ReleasePaperCard`. It is accepted from the host for any paper-held card, and players keep using `ReleaseCard` for their own cards.

- **Alternative:** separate self and host variants (`Rename` and `RenamePlayer`). Rejected: twice the commands for the same rule.

### Views and events
- `PlayerSummary` gains `resting` and `linked`. `linked` is true when the player has at least one device token.
- `PlayerStatsView` gains `nickname` and `left`.
- `OwnCardView` and `HeldCardView` replace `origin` with `origin` (`pool` | `paper`) plus `paper: bool` for the holding.
- `HostView` gains `linkCodes: [{ player, code }]`.
- New events: `PlayerRenamed`, `PlayerRestingChanged`, `PlayerLeft`, `LinkCodeGenerated` (hosts only), `LateCardAdded { card, prizePoolCents }`, and `GameCorrected { settlement, stats }`.
- After `GameCorrected` and `PlayerLeft` the application asks for a resync (a fresh snapshot for every device). Several parts of the views change at once, and resync already exists.

### Journal compatibility
`JOURNAL_VERSION` becomes 2. Version 1 journals replay commands whose domain semantics changed (physical registration, name checks), so they are not replayed. On startup the server logs and deletes sessions with an older journal version. No public deployment exists yet.

- **Alternative:** a version-1 replay path that keeps the old semantics. Rejected because no stored sessions need to survive.

## Risks / Trade-offs

- [The host corrects winners by mistake] → Corrections are only allowed until the next game opens, and each correction emits an event visible to every device. A wrong correction can be corrected again.
- [Late registration lets someone register a card after seeing the balls] → Only the host can register cards, only for paper cards, and only while paused. The host is the arbiter, as the spec already assumes.
- [The rename from `Physical` to paper-held touches many places in domain, application and protocol] → The changes are mechanical and the existing test suites cover them. Tests are updated in the final task group.
- [Names of players who left can be reused, so rankings may show two "Diego"] → Players who left are marked as left in stats views.
