## Context

Today a claim is checked against the player's marks intersected with the drawn balls, and an invalid claim is stored as `Rejected` immediately. Marks are restricted to drawn numbers, the claim buttons only light up when the marks are right, and bingo can be claimed while the line is open. The result is an app that plays for the player instead of reproducing a live bingo hall.

## Goals / Non-Goals

**Goals:**
- Players mark freely and claim whenever their own marks say so, right or wrong.
- The verdict is computed by the server from the balls drawn at claim time and shown to the host, who keeps the final say.
- Bingo is only claimable after the line is resolved.
- A wrong claim is discarded by the host in front of everyone: player, display and voice.

**Non-Goals:**
- Penalties for wrong claims.
- Automatic resolution of correct claims.

## Decisions

- **Verdict as a field, not a status.** `Claim` gains `correct: bool`, fixed at submission from `drawn` at that moment (marks ignored, paper and digital alike). Every claim starts `Pending`; `Rejected` now means "discarded by the host as not correct". Alternative considered: computing the verdict on the fly in views; rejected because more balls would turn a wrong claim right after the fact.
- **`RejectClaim { claim }` host command** in drawing or paused phases, only on pending claims (`InvalidClaim` otherwise). It emits `ClaimRejected { claim }` to everyone, followed by updated suggested winners. Rejecting does not resume the game; the host resumes as usual.
- **Resolution accepts only correct claims** (`ClaimNotCorrect`). Suggestions are the earliest correct pending claims. Incorrect pending claims of the figure are discarded on resolution, like the other non-selected claims.
- **`LineStillOpen`** is returned for bingo claims while the line is open, checked before the card ownership so the error is the same for host and player.
- **Marks** keep the on-card and ownership checks; the drawn check and the `NumberNotDrawn` error disappear.
- **Journal version 3**: stored sessions replay commands with the old rules (bingo before line, marks limited to drawn numbers), so journals of version 2 are discarded on restore instead of failing to replay.
- **Protocol version 5**: `ClaimView.correct`, `Command::RejectClaim`, `Event::ClaimRejected`, error codes `LineStillOpen` and `ClaimNotCorrect`.
- **Player claim bar**: a fixed bar above the tab bar lists one button per card whose marks complete the claimable figure and that has no pending claim for it. It reuses `ActionButton`.
- **Host verdict**: a reusable `ClaimVerdict` badge (green "Correcto" / pink "Incorrecto") used by the claim banner and the arbitration list. Incorrect claims have no checkbox and a "Descartar" button; correct ones keep the checkbox and also get "Descartar".
- **Display and voice** react to `ClaimRejected` with a short "not correct" announcement and phrase.

## Risks / Trade-offs

- Players may spam wrong claims → each one pauses nothing by itself and the host discards it with one tap; the whole room sees it, as in a hall.
- Old sites break on new fields → protocol version bump forces reload.
