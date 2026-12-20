# bingo/game-corrections Specification

## Purpose

Lets the host fix a game when physical players or cards were forgotten, or when winners must change: adding paper cards to a paused game and correcting a finished game before the next one opens.

## Requirements

### Requirement: Corrections update the results
Every correction of a finished game SHALL recalculate its settlement with the current prize pool and winners, and SHALL replace that game's record so statistics and rankings reflect the corrected result.

#### Scenario: Statistics after a correction
- **WHEN** the bingo winner of game 2 is corrected from Diego's card to Carmen's card
- **THEN** Diego's statistics no longer include that bingo and Carmen's do

### Requirement: Winners correction
Until the next game is opened, the host SHALL be able to replace the winners of a finished game by choosing the winning cards of the line, possibly none, and of the bingo, at least one. Each chosen card MUST be part of the game and have the figure complete with the game's drawn balls; marks are not required.

#### Scenario: Missed bingo winner
- **WHEN** the host corrects the finished game making Carmen's card, which nobody claimed for, the only bingo winner
- **THEN** the game's settlement pays the bingo prize to Carmen's card instead of the previous winner

#### Scenario: Winner with an incomplete figure
- **WHEN** the host chooses as bingo winner a card with numbers not drawn in that game
- **THEN** the correction is rejected with an invalid winner error and the game does not change

#### Scenario: No line winner after correction
- **WHEN** the host corrects a finished game leaving the line without winners
- **THEN** the line prize is added to the bingo prize as when the line is never claimed
