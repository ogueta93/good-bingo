# web/player-game Specification

## Purpose

Defines how a player follows and plays a game on the player screen: the draw, manual marking across their cards, line and bingo claims with their outcomes, and the results of each game.

## Requirements

### Requirement: Following the draw
While the game is drawing or paused, the player screen SHALL show:
- the game phase;
- the last ball drawn;
- how many balls have been drawn out of 90;
- the prize pool;
- a board of the numbers 1 to 90 with the drawn ones highlighted.

A newly drawn ball SHALL appear on the player screen without the player doing anything. While the game is paused, the screen SHALL say that the host is reviewing.

#### Scenario: New ball
- **WHEN** the host draws ball 42
- **THEN** every player screen shows 42 as the last ball, the drawn count goes up by one and 42 is highlighted on the board

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** the player screen says the game is paused while the host reviews claims

#### Scenario: Not taking part
- **WHEN** the drawing starts and the player holds no cards or is resting
- **THEN** the player screen follows the draw and says the player is not taking part in this game

### Requirement: Manual marking across cards
While the game is drawing or paused, the player SHALL mark numbers by tapping them on any of their digital cards, whether or not they have been drawn. Tapping a number SHALL mark it on every digital card of the player that contains it. Tapping a marked number SHALL unmark it on every one of those cards. The screen SHALL NOT mark any number by itself and SHALL NOT point out drawn numbers that are still unmarked or marked numbers that have not been drawn.

#### Scenario: Shared number
- **WHEN** ball 23 has been drawn and the player taps 23 on one card, and two of their four cards contain 23
- **THEN** 23 is marked on both cards that contain it

#### Scenario: Unmarking
- **WHEN** the player taps a marked 23
- **THEN** 23 is unmarked on every card that contains it

#### Scenario: Undrawn number
- **WHEN** the player taps 61 and 61 has not been drawn
- **THEN** 61 is marked like any other number, without any warning

#### Scenario: Paper card
- **WHEN** the player looks at a card held on paper during the drawing
- **THEN** its numbers cannot be marked and the card says that the host follows it

#### Scenario: Marks survive a reload
- **WHEN** the player reloads the page during the drawing
- **THEN** their cards show the same marks as before

### Requirement: Claiming line and bingo
While the game is drawing or paused, the player screen SHALL show a floating claim button for each digital card whose marks complete a figure that can be claimed:
- "Line" while the line is open and the card's marks cover a full row;
- "Bingo" once the line is resolved and the card's marks cover all 15 numbers.

The button SHALL depend only on the player's marks, not on the drawn balls. It SHALL name the card, stay visible while the page scrolls, and hide while that card's claim for the figure waits for the host. A claim SHALL be sent for the card and figure tapped, and its control SHALL show that it is busy until the reply arrives.

#### Scenario: Claiming line
- **WHEN** the player's marks complete a row on card 12 and they tap the floating line button
- **THEN** a line claim is sent for card 12, the button hides, and the card shows the claim as waiting for the host

#### Scenario: Line already resolved
- **WHEN** the host has resolved the line
- **THEN** no line button appears, and the bingo button appears for a card whose 15 numbers are marked

#### Scenario: No hint
- **WHEN** a card has a full row drawn but not marked
- **THEN** no claim button appears for it

#### Scenario: Wrong marks still show the button
- **WHEN** the player marks a full row on a card, one of whose numbers has not been drawn
- **THEN** the floating line button appears for that card

#### Scenario: Full card while the line is open
- **WHEN** the player marks all 15 numbers of a card while the line is still open
- **THEN** only the line button appears for that card

### Requirement: Claim outcomes
The player screen SHALL show the state of each of the player's claims on its card: waiting for the host, rejected as not correct, correct but not a winner, or winner. When a figure is resolved, the screen SHALL tell the player whether they won it and announce the winners of that figure by name.

#### Scenario: Winning claim
- **WHEN** the host resolves the line with the player's claim as a winner
- **THEN** the card shows the winning line and the screen announces that the player won the line

#### Scenario: Rejected claim
- **WHEN** the host rejects the player's incorrect bingo claim
- **THEN** the card shows the claim was not correct, and the player can fix their marks and claim again

#### Scenario: Valid but too late
- **WHEN** the host resolves the line and the player's correct claim was made after the winning one
- **THEN** the card shows the claim as correct but not a winner

#### Scenario: Someone else wins
- **WHEN** the host resolves bingo for another player
- **THEN** the player screen announces the winner by name and the game shows as finished

### Requirement: Results for the player
When a game finishes, the player screen SHALL show its settlement on the payout panel: the prize pool, each winning card with its player and amount, and the host's share. It SHALL highlight what the player won and show the player's session balance: games played, spent, won and net. Until the next game opens, the settlement SHALL follow any correction made by the host.

#### Scenario: Player won the line
- **WHEN** a game finishes and the player won the line with 2,00 €
- **THEN** the payout panel shows the line row with the player's name and 2,00 €, marked as the player's prize, and the session balance includes it

#### Scenario: Host corrects winners
- **WHEN** the host corrects the winners after the game finished
- **THEN** the player's settlement and balance update without reloading

#### Scenario: Next game
- **WHEN** the host opens the next game
- **THEN** the player screen returns to card selection with the player's cards kept and their marks cleared
