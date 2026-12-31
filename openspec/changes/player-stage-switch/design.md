# Design

## Context

The player's game box (`DrawingView.svelte`) holds the drum or board, the view and size buttons, the phase, the countdown and the notice for players who are not taking part. Its view and size are stored on each device. The session configuration can only change during card selection.

The claim review (`ClaimReview.svelte`) is slow because of layout, not the server or the scripts. Each card is a size container (`container-type: inline-size`) inside several nested CSS grids: the dialog, the figures, the claims and each claim. The browser lays the cards out again at every level. Measured in desktop Chrome on a production build, at 411 px wide without slowing the processor, from the tap to the next painted frame:

| Case | Open | Reject |
| --- | --- | --- |
| One claimed and one unclaimed card, today | 6.6 s, 6.58 s of it layout | 3.8 s |
| The same with plain blocks instead of the nested grids | 0.7 s, 0.06 s of it layout | 0.07 s |
| Five claims, today | more than 9 s | not measured |
| Five claims with plain blocks | 0.16 s | 0.15 s |

Removing the blur behind the dialog or the shadows made no difference with five claims.

## Goals / Non-Goals

**Goals:**

- One switch for all players, usable in the middle of a game.
- The cards get all the space of the box, in portrait and landscape.
- A claim review that responds at once on a phone.

**Non-Goals:**

- Hiding the drawn balls from the players' devices. They are public, and the site needs them to order the cards. This is a display choice, not a secret.
- A different choice for each player.
- Changing what the Game Master or the TV see.

## Decisions

- **Its own command, not a configuration field.** `setPlayerStage { visible }`, the event `playerStageChanged { visible }` and `playerStageVisible` in the public view. The configuration is locked once the drawing starts, and the Game Master may want to change this during a game.
- **The state lives in `bingo-application`**, beside the automatic drawing. It is not a rule of bingo, so the domain does not know about it.
- **`PROTOCOL_VERSION` goes up and `JOURNAL_VERSION` does not.** Stored sessions have no such command and replay exactly as before, with the box on.
- **One control in one place:** an icon button in the title row of the host's game box, present in every phase. The settings dialog only opens during card selection, and the controls block has no spare height on phones held sideways.
- **The whole box goes, title included.** The strip at the top keeps the pool, the balls count and the prizes, and the paused notice already floats above the bottom bar. The countdown and the last ball are left to the TV.
- **Players who are not taking part** have no cards to show, so their notice takes the place of the cards and sends them to the TV.
- **The device keeps its stored view and size**, so the box comes back as the player had it.
- `PlayLayout` accepts having no side column; the cards then take the full width.
- **Flatten the layout around the cards of the review.** The figures, each claim and, in `Dialog.svelte`, the panel and its content are plain blocks spaced with margins. The grids of the dialog itself were the most expensive part, so every dialog gains. Only the list of claims stays a grid, for its columns on wide screens. The cards keep being size containers, because their frames are drawn relative to their width.

## Risks / Trade-offs

- [The host's title row is tight on narrow phones, with the view switch, the last ball and the abort button] → Check it at 320 and 360 px in Spanish, the longest texts, in every phase.
- [The measurements come from a computer, not from the phone where the delay was seen, a Xiaomi 15S with Brave] → It uses the same browser engine. The user approved the change without checking it on that phone.
- [Other places show cards inside nested grids] → Measured with the processor slowed four times, the player's cards, the card styles and the paper card dialog stay under half a second, so they do not change.
- [Without a TV, players cannot see the balls while the box is off] → The box starts on, and the switch says what it does.
