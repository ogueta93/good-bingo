# Proposal

## Why

The web foundation lets a host create a session, but the host screen is still a placeholder, so no game can move forward: nobody can start the drawing, draw balls or resolve claims. The server already accepts every host command. The host controller is the screen that makes a session playable from a phone or tablet, while the TV shows the game.

## What Changes

- The host role screen becomes the host controller, designed for a phone first and also usable on a tablet. It replaces the placeholder and keeps the shell (game code, connection status, language, leaving the device).
- **Game flow:**
  - before drawing, change the card price and prize percentages and add series;
  - start drawing, draw a ball, pause and resume;
  - switch automatic drawing on with an interval or off, with a countdown to the next ball;
  - after the game, open the next game or close the session.

  Each control is offered only when the game's phase allows it.
- **Following the game:**
  - the last ball, a 1–90 board of drawn balls and the prize pool;
  - each player's line and bingo progress and win probabilities;
  - the settlement of the finished game and the session totals per player.
- **Claims:**
  - a pending claim is shown prominently with a one-tap pause;
  - while paused, the host reviews the pending claims of each figure with the server's suggested winners preselected, sees each claimed card against the drawn balls, and resolves the figure;
  - the host can also claim line or bingo for any card of the game, which is the only way to claim for paper cards.
- **Players:**
  - add players without a device, rename players, set resting before a game, and remove players between games;
  - release all cards of a resting player;
  - for each player, see their cards and how much they owe for the game.
- **Link codes:** generate a link code for a player and show it as a QR code and as text. Scanning the QR opens the site and joins as that player.
- **Paper cards:**
  - register a paper card for a player by typing its 15 numbers row by row; the app places them in their columns and checks the card rules before sending;
  - release a paper card;
  - while paused or after the game finishes, register forgotten paper cards into the current game.
- **Corrections:** after a game finishes and until the next one opens, replace the line and bingo winners by choosing cards whose figure is complete.
- **Sharing host access:**
  - show the private host code as a QR code and as text, so another phone or tablet can become a host controller;
  - regenerate the host code, which disconnects every other host controller. The host code is never shown on the display.
- **Join links** can also carry the host code. A link that carries a link code or a host code joins directly and is then removed from the address bar and the browser history, so the secret does not stay visible.
- **A claim pauses automatic drawing:** when someone claims while auto-draw is on, the server pauses the game so the host can check it, as a caller stops the drum in a hall. Found while verifying this change.
- New reusable components for the role screens to come: ball, number board, card grid, QR code, confirmation dialog and countdown.

## Capabilities

### New Capabilities
- `web/host-game-control`: running a game from the host controller, covering configuration before drawing, series, starting, drawing, pausing, automatic drawing, next game and closing the session. It also covers what the host sees of the game: drawn balls, prize pool, progress, probabilities, settlement and session totals.
- `web/host-claims`: showing pending claims, arbitrating them with suggested winners, claiming on behalf of any card, and correcting the winners of a finished game.
- `web/host-players`: managing players and their cards from the host controller: adding, renaming, resting, removing, releasing a resting player's cards, link codes with QR, and registering, late-registering and releasing paper cards.
- `web/host-access`: showing the host code and sharing it by QR, and regenerating it.

### Modified Capabilities
- `web/session-entry`: join links can carry a host code, and links carrying a link code or a host code are removed from the address and history after joining.
- `server/auto-draw`: a claim made while auto-draw is on pauses the game.

## Impact

- `web/src/ui/screens/host/`: the new host controller screens. The host placeholder in `SessionSummary` goes away for the host role.
- `web/src/ui/components/`: the new reusable components.
- `web/src/domain/`: pure helpers for laying out a paper card from 15 typed numbers, checking it against the card rules, and checking figures against drawn balls.
- `web/src/application/`: a host use-case layer that turns host intentions into protocol commands over `SessionConnection`.
- `web/src/ui/router/routes.ts`: the host code parameter in join links, and replacing the address after a secret link is used.
- `web/messages/*.json`: new Spanish and English texts.
- **New dependency:** a small QR code encoder (`uqr`, MIT, no dependencies) that runs in the browser. No codes are sent to any external service.
- `crates/bingo-application`: claims pause the game when auto-draw is on. No protocol changes: the existing claim and pause events describe it.
