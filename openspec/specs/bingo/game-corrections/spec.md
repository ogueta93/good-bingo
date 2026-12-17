# bingo/game-corrections Specification

## Purpose

Lets the host fix a game when physical players or cards were forgotten, or when winners must change: adding paper cards to a paused game and correcting a finished game before the next one opens.

## Requirements

### Requirement: Late registration while paused
While a game is paused, the host SHALL be able to register a physical card for any player still in the session, including players added during the game. The card joins the current game immediately and its price is added to the game's prize pool.

#### Scenario: Forgotten paper player calls line
- **WHEN** the game is paused after Carmen calls line, and the host adds Carmen and registers her paper card
- **THEN** Carmen's card takes part in the current game and the prize pool grows by one card price

#### Scenario: Forgotten card of a registered player
- **WHEN** the game is paused and the host registers a second paper card for Diego, who already plays one
- **THEN** both of Diego's cards take part in the current game

#### Scenario: Registering while drawing
- **WHEN** the host registers a physical card while the game is drawing
- **THEN** the request is rejected with a game not paused error

### Requirement: Late cards are checked against every drawn ball
A card added to a game in progress SHALL be treated as if it had played from the first ball: its line and bingo progress and the validity of claims for it SHALL be computed with every ball drawn so far.

#### Scenario: Claim right after late registration
- **WHEN** a late card has a row whose 5 numbers were drawn before it was registered and the host claims line for it
- **THEN** the claim is valid

### Requirement: Only paper cards join a game late
Cards SHALL only join a game in progress through physical card registration. Reserving pool cards for a game in progress SHALL remain impossible.

#### Scenario: Digital reservation during a pause
- **WHEN** a player tries to reserve a pool card while the game is paused
- **THEN** the request is rejected with a selection closed error

### Requirement: Correcting a finished game
After a game finishes and until the next game is opened, the host SHALL be able to register forgotten physical cards into that game, with the same rules as late registration while paused. Each card adds its price to the game's prize pool.

#### Scenario: Forgotten card found after the bingo
- **WHEN** the game has finished and the host registers a forgotten paper card for Carmen
- **THEN** the card is added to the finished game, the prize pool grows by one card price and the settlement is recalculated

#### Scenario: Next game already opened
- **WHEN** the host tries to correct the previous game after opening the next one
- **THEN** the request is rejected with an invalid session state error

### Requirement: Correcting the winners of a finished game
Until the next game is opened, the host SHALL be able to replace the winners of a finished game by choosing the winning cards of the line, possibly none, and of the bingo, at least one. Each chosen card MUST be part of the game and have the figure complete with the game's drawn balls; marks are not required.

#### Scenario: Forgotten player was the real bingo winner
- **WHEN** the host corrects the finished game making Carmen's late card the only bingo winner
- **THEN** the game's settlement pays the bingo prize to Carmen's card instead of the previous winner

#### Scenario: Winner with an incomplete figure
- **WHEN** the host chooses as bingo winner a card with numbers not drawn in that game
- **THEN** the correction is rejected with an invalid winner error and the game does not change

#### Scenario: No line winner after correction
- **WHEN** the host corrects a finished game leaving the line without winners
- **THEN** the line prize is added to the bingo prize as when the line is never claimed

### Requirement: Corrections update the results
Every correction of a finished game SHALL recalculate its settlement with the current prize pool and winners, and SHALL replace that game's record so statistics and rankings reflect the corrected result.

#### Scenario: Statistics after a correction
- **WHEN** the bingo winner of game 2 is corrected from Diego's card to Carmen's card
- **THEN** Diego's statistics no longer include that bingo and Carmen's do
