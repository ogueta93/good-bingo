# Proposal

## Why

A family game at home needs a shared screen: everyone in the room should see the ball, the board, who is claiming and who won. Host and player screens are now done, but the display (TV) role is still a placeholder.

## What Changes

- Replace the display placeholder with a full-screen TV screen built from the kit-look components, in both looks: with the kit and with CSS only. The TV is read-only.
- **Card selection:**
  - the game code in large type and a QR code to join as a player;
  - the players who have joined, with their number of cards;
  - the card price and the prize pool so far.

  The QR code disappears when the drawing starts.
- **Drawing:**
  - the large drum, which spins on each new ball;
  - the last ball, large, with its roll entrance;
  - the board of numbers 1 to 90;
  - balls drawn, the prize pool, and the countdown when auto-draw is on;
  - a paused notice;
  - a short ranking of the players closest to line and to bingo, as progress bars.
- **Claims:**
  - a large announcement while a claim waits for the host ("Ana claims line!");
  - once the figure is resolved, the winning cards with their numbers, the drawn ones marked, and the winners' names.
- **Finished game:** the settlement on the payout panel. It follows the host's corrections.
- **Ball calling by voice:**
  - the TV calls each new ball, and line and bingo claims and wins, with the browser's own speech synthesis, in the screen's language;
  - a button turns the voice on or off, and the choice is remembered on that device;
  - nothing leaves the device;
  - browsers only allow sound after a tap, so the TV asks for one tap to turn the voice on.
- **Server:** the cards of winning claims, and of winners set by a correction, become part of the public view, with their layouts. They are public once they win. The protocol version increases so outdated sites are asked to reload.

## Capabilities

### New Capabilities
- `web/display-screen`: what the TV shows in each phase:
  - inviting players during card selection;
  - following the draw;
  - claim announcements and winning cards;
  - the settlement.
- `web/ball-calling`: calling balls, claims and wins aloud on the TV. Covers the voice and its language, turning it on and off, and the tap browsers require.

### Modified Capabilities
- `server/realtime-protocol` gets two new requirements:
  - "Winning cards are public": the public view carries the layouts of the winning cards, and the protocol version increases;
  - "Winning cards follow resolutions": the figure-resolved and correction events carry them, and the next game empties them.
- `web/appearance`:
  - "Kit pieces on each screen" also covers the display screen: the large kit drum, the kit's board frame and the payout panel.
  - Balls become the site's own vector pixel-style balls, with decade colors and pixel digits (new "Game balls" and "Pixel numbers"); the kit's ball sprites and ball-roll animation are no longer used.
  - Frames get a finer pixel scale than the drum on screens 1440 px wide or more.
  - The drum becomes the site's own animated vector drum (new "Drawing drum"), shown with or without the kit; the kit's drum sprites are no longer used.
  - The board becomes the site's own casino-style vector board (new "Number board"); the kit's table frame is no longer used.

## Impact

- **Server (`crates/`):**
  - `bingo-protocol`: `GameView` gains `winningCards`, the figure-resolved and game-corrected events carry them, and the protocol version goes from 3 to 4;
  - `bingo-application`: builds them from the session's cards;
  - regenerated TypeScript types and web transcripts.
- **Frontend (`web/`):**
  - new `DisplayScreen` and its sections under `ui/screens/display/`;
  - a speech port in the application layer, with a Web Speech adapter;
  - the session state reducer handles the new event fields;
  - `RoleScreen` routes the display role to the new screen;
  - new Spanish and English messages.
- **Specs:** none removed. The session-state rule that every event is applied as the server would send it already covers the new fields.
- **Tests:** server tests for the winning cards, and web domain, application and UI tests, after human approval.
