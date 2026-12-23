## 1. Domain: behaviour facts

- [x] 1.1 Add `GameConduct` per player to `Game`: wrong claims and late claims (3+ balls after the figure was first complete) counted in player claims, corrected numbers from rejected claims' `MarkCorrection`, unmarked numbers from player unmarks
- [x] 1.2 Record the resting players when drawing starts, and count released cards with a player-only `Session::release_own`
- [x] 1.3 Copy conduct and resting players into `GameRecord::of_finished` so corrections keep them and aborts discard them

## 2. Domain: awards and gala

- [x] 2.1 Create `awards.rs` with `AwardKind`, `Award`, `AwardFigure` and one function per award following the spec table (shared ties, thresholds, no floats)
- [x] 2.2 Add `SessionLedger::awards()` returning the awards that have a winner, and the gala podium (top 3 by amount won, excluding zero)
- [x] 2.3 Make `Session::close` take a random source and store a `Gala` of up to 8 shuffled awards plus podium when at least one game finished; expose `Session::gala()`

## 3. Application, protocol and server

- [x] 3.1 Run `CloseSession` with the recording random source; bump `JOURNAL_VERSION` to 8 (older stored sessions are discarded, as before)
- [x] 3.2 Add `GalaView`, `AwardView`, `AwardKind` and `PodiumPlaceView` to `bingo-protocol`, `PublicView.gala`, bump `PROTOCOL_VERSION` to 10, fill them in `views.rs`
- [x] 3.3 Regenerate the TypeScript protocol types and restart the dev server

## 4. Web: player notice

- [x] 4.1 Add the `sessionClosed` notice (with or without gala) to the session state and show it sticky in `PlayerNotice`, with es/en messages

## 5. Web: gala on the display

- [x] 5.1 Add es/en messages for the gala title, the 22 award titles and explanations, figure labels and the closing message
- [x] 5.2 Build `GalaStage` (curtains, sweeping spotlights, chasing marquee bulbs) and `GalaTransition` (curtain, iris, marquee wipe, falling curtain; never the same twice in a row; fade under reduced motion)
- [x] 5.3 Build `AwardCard` (title, explanation, suspense, spotlight reveal of up to 3 names plus "N more", figure or card, confetti) and `GalaPodium` (3rd, 2nd, 1st with coins, closing message when empty)
- [x] 5.4 Build `AwardsGala` sequencing intro → awards (8 s each) → podium that stays, and show it in `DisplayScreen` when the closed session has a gala
- [x] 5.5 Add a sandbox scenario with a closed session and a full gala, and one with a closed session without a gala

## 6. Gala sound

- [x] 6.1 Prepare a listening page with CC0 candidates for the cabaret track, drum roll and fanfare; the user picks them
- [x] 6.2 Add the chosen clips through `tools/sound/generate.py`, update `CREDITS.md`, add `drum-roll` and `fanfare` effects and the `cabaret` track outside the music rotation
- [x] 6.3 Play the gala sounds from the display sound: cabaret track looping instead of game music, drum roll on each suspense, fanfare on each reveal, applause on the first place; all behind the speaker button and mix

## 7. Special number scene sounds

- [x] 7.1 Prepare a listening page with CC0 candidates for each special number scene; the user picks them
- [x] 7.2 Add the chosen clips through `tools/sound/generate.py` with cuts that fit the 3 s scene, and update `CREDITS.md`
- [x] 7.3 Add the scene effects and their cues timed to each animation, and play them from the display when a scene starts, cancelled when it ends

## 8. Review and publish

- [x] 8.1 Check the gala and the scene sounds on a 1920×1080 and a 1024×600 TV in the sandbox, republish to Cloudflare and ask the user for approval

## 9. Tests (after approval)

- [x] 9.1 Domain tests: each behaviour fact, each award with and without a winner and with ties, gala draw of 8 / fewer / none, podium
- [x] 9.2 Application tests: replay reproduces the gala, gala view contents, protocol version 10; regenerate the web transcript fixture
- [x] 9.3 Web tests: player closed notice, display gala sequence with fake timers (intro, awards, podium stays, no gala case, reduced motion), gala sounds, scene sound cues (timing, cancelled by a new ball, silent with sound off)
- [x] 9.4 Run `cargo test`, `cargo clippy --all-targets`, `cargo fmt --all --check`, `npm test`, `npm run check` and `openspec validate session-awards-gala`
