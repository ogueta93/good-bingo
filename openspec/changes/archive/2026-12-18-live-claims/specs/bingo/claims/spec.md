# Spec Delta

## ADDED Requirements

### Requirement: Bingo after the line
Bingo SHALL be claimable only once the line has been resolved. While the line is open, a bingo claim from a player or a host SHALL be rejected with a line still open error.

#### Scenario: Bingo claimed before the line
- **WHEN** a player claims bingo while the line is still open
- **THEN** the claim is rejected with a line still open error and no claim is recorded

#### Scenario: Bingo after the line is won
- **WHEN** the host has resolved the line and a player claims bingo
- **THEN** the bingo claim is recorded and waits for the host

### Requirement: Rejecting a claim
While the game is drawing or paused, the host SHALL be able to reject any waiting claim. A rejected claim SHALL no longer wait, SHALL NOT be selectable as a winner and SHALL NOT change the figure, the prizes or the game phase. The player SHALL be able to claim again for the same card and figure later.

#### Scenario: Host rejects a wrong line
- **WHEN** the host rejects Ana's incorrect line claim
- **THEN** the claim is recorded as rejected, the line stays open and the game can be resumed

#### Scenario: Claiming again after a rejection
- **WHEN** Ana's line claim for card 12 was rejected and she claims line again for card 12 after more balls
- **THEN** a new claim is recorded for card 12 at the new draw position and waits for the host

#### Scenario: Rejecting a claim that no longer waits
- **WHEN** the host rejects a claim that was already won, discarded or rejected
- **THEN** the rejection is refused with an invalid claim error

## MODIFIED Requirements

### Requirement: Manual marking
While the game is drawing, a player SHALL be able to mark and unmark any number of their own cards that are not held on paper, whether or not it has been drawn. Marks SHALL NOT decide whether a claim is correct.

#### Scenario: Marking a drawn number
- **WHEN** a player marks a drawn number that is on their card
- **THEN** the number is recorded as marked on that card

#### Scenario: Marking an undrawn number
- **WHEN** a player marks a number on their card that has not been drawn
- **THEN** the number is recorded as marked on that card

#### Scenario: Marking a number not on the card
- **WHEN** a player marks a number that is not on the card
- **THEN** the mark is rejected with a number not on card error

#### Scenario: Marking another player's card
- **WHEN** a player marks a number on a card they do not hold
- **THEN** the mark is rejected with a card not owned error

#### Scenario: Unmarking a number
- **WHEN** a player unmarks a previously marked number
- **THEN** the number is no longer marked on that card

#### Scenario: Marking a card held on paper
- **WHEN** a player marks a number on a card they hold on paper
- **THEN** the mark is rejected with a physical card not markable error

### Requirement: Claim submission
While the game is drawing, a player SHALL be able to claim the line while it is open, and the bingo once the line is resolved, for one of their cards not held on paper. The host SHALL be able to claim for any card of the game, and only the host SHALL claim for cards held on paper. Each claim SHALL record:
- the card and the figure;
- the draw position of the last ball drawn when it was made;
- its verdict.

Every accepted claim SHALL wait for the host, whatever its verdict.

#### Scenario: Claim records the current ball
- **WHEN** a player claims line after the 9th ball has been drawn
- **THEN** the claim is recorded with draw position 9

#### Scenario: Host claims for a physical card
- **WHEN** the line is resolved and the host claims bingo for a card held on paper
- **THEN** the claim is recorded for that card and waits for the host

#### Scenario: Player claims for a physical card
- **WHEN** a player tries to claim for a card held on paper
- **THEN** the claim is rejected with a host-only claim error

#### Scenario: Line claim after line is closed
- **WHEN** a player claims line after the line prize has been resolved
- **THEN** the claim is rejected with a figure closed error

#### Scenario: Claims do not stop the draw
- **WHEN** a claim is waiting and the host has not paused the game
- **THEN** the host can keep drawing balls

### Requirement: Claim validity
The system SHALL give every claim a verdict when it is made:
- **correct** if, at its recorded draw position, the card has the figure complete with drawn numbers: a line needs one full row; a bingo needs all 15 numbers;
- **incorrect** otherwise.

The player's marks SHALL NOT change the verdict. An incorrect claim SHALL still wait for the host and SHALL NOT change the game until the host rejects it.

#### Scenario: Valid line claim
- **WHEN** a player claims line for a card with a row whose 5 numbers are drawn
- **THEN** the claim is correct

#### Scenario: Complete but unmarked row
- **WHEN** a player claims line for a card whose row is fully drawn but one number is not marked
- **THEN** the claim is correct, because the balls decide and not the marks

#### Scenario: Incomplete figure
- **WHEN** a player claims bingo for a card with 14 of 15 numbers drawn, after marking an undrawn number
- **THEN** the claim is incorrect and waits for the host

#### Scenario: Valid physical card claim
- **WHEN** the host claims line for a card held on paper with a fully drawn row
- **THEN** the claim is correct without any marks

#### Scenario: Invalid claim has no effect on the game
- **WHEN** an incorrect claim is submitted
- **THEN** it waits for the host as incorrect, and no prize or game state changes

### Requirement: Host arbitration
While the game is paused, the host SHALL resolve the waiting correct claims of a figure by choosing one or more of them as winners. The system SHALL suggest as winners the correct claims with the earliest draw position. Only correct claims SHALL be selectable. Waiting incorrect claims of the figure SHALL be discarded when it is resolved.

#### Scenario: Earlier claim is suggested
- **WHEN** Diego's correct line claim was made at draw position 9 and Alejandro's at draw position 10
- **THEN** the system suggests Diego's claim as the only winner

#### Scenario: Claims at the same ball are suggested together
- **WHEN** two correct line claims were made at the same draw position
- **THEN** the system suggests both claims as winners

#### Scenario: Host chooses winners
- **WHEN** the host selects one or more correct claims as winners of a figure
- **THEN** the figure is resolved with those winners, and the remaining waiting claims of that figure are discarded

#### Scenario: Selecting an invalid claim
- **WHEN** the host selects an incorrect claim as winner
- **THEN** the resolution is rejected with a claim not correct error and the figure stays open
