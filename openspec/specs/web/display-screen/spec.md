# web/display-screen Specification

## Purpose

Defines what the display (TV) shows in each phase of a game: inviting players during card selection, following the draw, announcing claims and winning cards, and the settlement. The display is read-only and meant to be seen from across a room.

## Requirements

### Requirement: Read-only screen for a room
The display screen SHALL offer no game controls. It SHALL use the whole screen for the game. Its main content SHALL be readable from a few metres away on a 1920×1080 TV: the last ball, the board, the counters and the announcements. The display SHALL keep the role screen's game code, connection status, language selector and the option to leave on that device.

#### Scenario: Nothing to control
- **WHEN** the display shows a game being drawn
- **THEN** it shows no button that changes the game

#### Scenario: Reconnecting
- **WHEN** the display loses its connection during the drawing
- **THEN** it keeps showing the game as it was and says it is reconnecting, and it catches up when the connection is back

### Requirement: Inviting players during card selection
While card selection is open, the display SHALL show:
- the game code in large type;
- a QR code that opens the player join form for the session;
- the players who have joined, with their number of cards, and which of them are resting;
- the card price and the prize pool so far.

The QR code SHALL not be shown once the drawing starts. The display SHALL never show the host code.

#### Scenario: Joining from the TV
- **WHEN** a guest scans the QR code on the TV
- **THEN** their phone opens the player join form with the game code filled in

#### Scenario: New player appears
- **WHEN** Ana joins and takes three cards
- **THEN** the display lists Ana with three cards without reloading

#### Scenario: Drawing starts
- **WHEN** the host starts the drawing
- **THEN** the QR code and the player list give way to the draw

### Requirement: Following the draw on the display
While the game is drawing or paused, the display SHALL show, with the board as the main and largest element on landscape screens:
- the large drum;
- the last ball, large, with its roll entrance;
- a board of the numbers 1 to 90 with the drawn ones highlighted and the last one set apart;
- how many balls have been drawn out of 90, and the prize pool;
- the time until the next ball while auto-draw is on;
- a notice while the game is paused.

#### Scenario: New ball
- **WHEN** the host draws ball 42
- **THEN** the display shows 42 as the last ball with its entrance, 42 is highlighted on the board, and the count goes up by one

#### Scenario: Auto-draw countdown
- **WHEN** auto-draw is on with 8 seconds between balls
- **THEN** the display counts down to the next ball

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** the display says the game is paused

### Requirement: Live standings on the display
While the game is drawing or paused, the display SHALL show a live standings widget with up to ten players who are taking part. Each row SHALL show only the position, the name and the percentage of the player's best card towards the figure followed: line while the line is open, then bingo. The widget SHALL name that figure. Rows SHALL go from the highest percentage to the lowest and update with each ball. Resting players and players without cards SHALL be left out.

#### Scenario: Line resolved
- **WHEN** the line has been resolved
- **THEN** the widget switches to bingo and orders the players by how close they are to bingo

### Requirement: Standings moves
When a player changes position in the live standings, the row SHALL move to its new place with an animation and show for a moment whether it went up or down. When a person prefers reduced motion, rows SHALL change place without moving.

#### Scenario: Standings follow the draw
- **WHEN** a ball takes Ana's best card from 40% to 60% of a line, ahead of Leo at 40%
- **THEN** Ana's row climbs above Leo's with an up marker, and Leo's row moves down with a down marker

### Requirement: Claim announcements on the display
While a claim waits for the host, the display SHALL show a large announcement with the player's name and the figure, for example "Ana claims line!". If several claims are waiting, it SHALL name all of them. The announcement SHALL disappear when no claim is waiting. When the host rejects a claim, the display SHALL say for a few seconds that the player's claim was not correct.

#### Scenario: Claim waiting
- **WHEN** Ana claims bingo
- **THEN** the display announces that Ana claims bingo until the host resolves or rejects it

#### Scenario: Rejected claim
- **WHEN** the host rejects Ana's claim and no other claim is waiting
- **THEN** the claim announcement disappears, the display says that Ana's bingo was not correct, and then the draw is shown again

### Requirement: Winning cards on the display
When a figure is resolved with winners, the display SHALL show:
- the figure;
- each winning card with its number, its numbers laid out as on the card, and the drawn ones marked;
- the name of the player who holds it.

The winning cards of the line SHALL stay visible next to the draw until bingo is resolved. After a correction by the host, the display SHALL show the corrected winners.

#### Scenario: Line won
- **WHEN** the host resolves the line with Ana's card 12 as the winner
- **THEN** the display shows "Line" with card 12, its numbers with the drawn ones marked, and Ana's name

#### Scenario: Two winners
- **WHEN** bingo is resolved with two winning cards
- **THEN** the display shows both cards with their players

#### Scenario: Corrected winners
- **WHEN** the host corrects the bingo winners after the game finished
- **THEN** the display shows the corrected winning cards and names without reloading

### Requirement: Settlement on the display
When a game finishes, the display SHALL show its settlement on the payout panel: the prize pool, each winning card with its player and amount, and the host's share. It SHALL follow any correction until the next game opens. When the next game opens, the display SHALL return to card selection.

#### Scenario: Game finished
- **WHEN** bingo is resolved and the game finishes
- **THEN** the display shows the winning cards and the payout panel with the line and bingo prizes and the host's share

#### Scenario: Next game
- **WHEN** the host opens the next game
- **THEN** the display shows the game code, the QR code and the players again, and the board is empty
