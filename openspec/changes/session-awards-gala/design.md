# Design

## Context

- `Session::close` exists and is refused while a game is in play. The host already has a "Close session" panel with confirmation, and the display shows a plain "session closed" text when `public.closed` is set.
- Finished games are kept as `GameRecord`s in the `SessionLedger` (`bingo-domain/src/stats.rs`). Statistics are derived from them, and they are rebuilt by replaying the command journal.
- Every journal record stores the random values its command consumed (`RecordingRandom` / `ReplayRandom`), so a command that draws at random replays identically. `CloseSession` currently runs with `NoRandom`.
- Players already receive notices from the server (`notices.rs`) and `PlayerNotice.svelte` supports sticky notices (the aborted-game notice).
- Display sounds go through `display-sound.ts` and the audio port, with clips under `web/src/assets/sound` and credits in `CREDITS.md`.

## Goals / Non-Goals

**Goals:**
- Award computation and gala draw live in the domain, deterministic on replay.
- One gala shared by every display, unchanged after a restart.
- Gala presentation is pure client-side timing over a fixed gala view.

**Non-Goals:**
- Host controls for the gala, awards on host or player screens, cross-session awards.

## Decisions

### Behaviour facts live in the game and move into its record

A `GameConduct` (per player: wrong claims, corrected numbers, late claims, released cards, unmarked numbers) is accumulated in `Game` and copied into `GameRecord` by `of_finished`, together with the set of players resting when drawing started. Aborting a game replaces `Game` with a fresh one, so its facts are discarded for free. A correction rebuilds the record from the same game, so facts survive.

- Wrong claim: counted in `Game::claim` when the verdict is incorrect and the claimant is a player.
- Late claim: at claim time, scan the draw history for the first position at which the card had the figure complete (the existing `figure_complete`), and count it when `current position - first complete position >= 3`.
- Corrected numbers: the size of `MarkCorrection.unmarked` when a claim is rejected.
- Unmarked numbers: counted in `Session::unmark` (player command only; corrections do not go through it).
- Released cards: the application calls a player-specific release (`Session::release_own`) for `Role::Player` and the existing release for host commands, so only the player's own releases count. Releases happen during card selection of the game that will finish, so they belong to its record.
- Rested: `Session::start_drawing` stores the resting players in the game.

Alternative: count these from `SessionEvent`s in the application layer. Rejected, because the domain already owns statistics and would need the claimant and role context anyway.

### Awards module

`bingo-domain/src/awards.rs` defines `AwardKind` (22 variants), `Award { kind, winners: Vec<PlayerId>, figure: AwardFigure, card: Option<CardId> }`, where `AwardFigure` is a count, an amount or a ball count. `SessionLedger::awards()` returns every award that has a winner, each one computed by a small function over the records and existing player stats (reusing `game_highlights`, `player_highlights`, `player_stats`). Ties are collected as shared winners in player id order. Francotirador compares ratios exactly as `won * other_spent` vs `other_won * spent`, without floats.

### Gala drawn on close with the recorded random source

`Session::close` now takes a random source: it computes the eligible awards, shuffles them with the existing `shuffle`, keeps the first 8 and stores a `Gala { awards, podium }` in the session. The podium is the first 3 of the player ranking by amount won, leaving out zero. Because the shuffle's random values are stored in the `CloseSession` journal record, replay reproduces the same gala.

Journal compatibility: `JOURNAL_VERSION` goes to 8, because a version 7 `CloseSession` recorded no random values. Following the existing rule, the server discards stored sessions of an older journal version on start-up.

### Protocol

`PublicView` gains `gala: Option<GalaView>`, with `GalaView { awards: Vec<AwardView>, podium: Vec<PodiumPlaceView> }`. `AwardView { kind: AwardKind, winners: Vec<u32>, count: Option<u32>, amount_cents: Option<u32>, card: Option<u32> }`. Names are resolved by the client from the player list, so renames apply. `PROTOCOL_VERSION` goes to 10 and the TypeScript types are regenerated.

### Display gala

- `DisplayScreen` renders `AwardsGala` instead of the closed text when `view.public.gala` is present.
- `AwardsGala.svelte` is a small state machine (`intro` → `award[i]` → `podium`) driven by timers started on mount, so a late or reloaded display starts from the intro. `SCREEN_MS = 8000`, intro about 6 s, reveal after about 2.5 s of suspense, podium places about 3 s apart.
- Reusable pieces: `GalaStage` (curtains, spotlights, marquee bulbs frame), `GalaTransition` (picks curtain, iris, marquee wipe and flip in a rotation that never repeats the previous one), `AwardCard` (title, explanation, reveal), `GalaPodium`, and reuse of the existing confetti and coin sprites from the special number scenes.
- Award texts are Paraglide messages `award_<kind>_title` and `award_<kind>_text`, plus pluralised figure labels, in es and en.
- Reduced motion: transitions become fades, and spotlights and confetti are static, following the existing `prefers-reduced-motion` pattern.

### Gala sound

New effects `drum-roll` and `fanfare`, and a dedicated track `cabaret` outside `TRACKS`, so it is not in the music panel rotation. `display-sound` gains a gala mode: while the gala is on, game music stops and the cabaret track loops. The gala component asks for the drum roll at the start of each suspense, and the display delays it so its cymbal crash lands on the reveal, the fanfare on each reveal, and `bingo-won` (applause) on the first place. Assets are CC0 picked by the user, normalised by `tools/sound/generate.py`, and credited.

### Special number scene sounds

Each scene has a list of cues (effect, milliseconds after the scene starts) in `domain/special-numbers.ts`, timed to its animation (for example the 90: lever at 0, reels start at 450, reels stop at 1250, jackpot at 1300, coins at 1400, matching `GrandpaScene`). A small display helper schedules the cues when a scene starts and cancels them when it ends, so a new ball also silences the pending ones. The clips are cut by `tools/sound/generate.py` to fit inside the 3 s scene and go through the display sound like any effect, so they follow the speaker button and the effects volume. They play over the voice's phrase, so they are short and normalized like the other effects.

### Player notice

`SessionClosed` already reaches clients. The player's `SessionNotice` gains `sessionClosed { gala: boolean }`, shown sticky by `PlayerNotice`.

## Risks / Trade-offs

- [Many awards with thresholds could feel arbitrary] → Thresholds are written in the spec and are easy to tune in one place.
- [Late-claim scan per claim costs one pass of up to 90 balls] → Negligible.
- [A display that reloads replays the gala from the start] → Accepted. It is also the way to show it again.
- [Ongoing sessions are lost when this version is deployed] → Same as earlier journal changes. Deploy between game nights.
- [Large view payload] → At most 8 awards. Small.

## Migration Plan

No data migration. Sessions stored with journal version 7 are discarded on start-up, as with every earlier journal version change.

## Open Questions

- Final choice of music track, drum roll and fanfare, from candidates the user listens to before implementation of the sound task.
