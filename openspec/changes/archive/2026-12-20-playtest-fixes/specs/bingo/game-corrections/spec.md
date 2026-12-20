## REMOVED Requirements

### Requirement: Late registration while paused
**Reason**: The host no longer adds forgotten cards to a game in progress; cards only take part when they are held at the start of drawing.
**Migration**: Register paper cards while card selection is open, before drawing starts.

### Requirement: Late cards are checked against every drawn ball
**Reason**: Cards can no longer join a game in progress.
**Migration**: None.

### Requirement: Only paper cards join a game late
**Reason**: No card joins a game in progress, paper or digital.
**Migration**: None.

### Requirement: Correcting a finished game
**Reason**: Forgotten cards are no longer added to a finished game; only its winners can be corrected.
**Migration**: Use the winners correction of a finished game.

### Requirement: Correcting the winners of a finished game
**Reason**: Replaced by "Winners correction", whose scenarios no longer rely on forgotten cards.
**Migration**: None; the behaviour is the same.

## ADDED Requirements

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
