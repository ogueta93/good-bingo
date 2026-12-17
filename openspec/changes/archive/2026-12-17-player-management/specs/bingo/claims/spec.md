# Spec Delta

## MODIFIED Requirements

### Requirement: Manual marking
While the game is drawing, a player SHALL be able to mark and unmark numbers on their own cards that are not held on paper. Only numbers that have been drawn SHALL be markable.

#### Scenario: Marking a drawn number
- **WHEN** a player marks a drawn number that is on their card
- **THEN** the number is recorded as marked on that card

#### Scenario: Marking an undrawn number
- **WHEN** a player marks a number that has not been drawn
- **THEN** the mark is rejected with a number not drawn error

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
While the game is drawing, a player SHALL be able to claim line or bingo for one of their cards not held on paper. The host SHALL be able to claim for any card of the game, and only the host SHALL claim for cards held on paper. Each claim SHALL record the card, the figure and the draw position of the last ball drawn when it was made.

#### Scenario: Claim records the current ball
- **WHEN** a player claims line after the 9th ball has been drawn
- **THEN** the claim is recorded with draw position 9

#### Scenario: Host claims for a physical card
- **WHEN** the host claims bingo for a card held on paper
- **THEN** the claim is recorded for that card

#### Scenario: Player claims for a physical card
- **WHEN** a player tries to claim for a card held on paper
- **THEN** the claim is rejected with a host-only claim error

#### Scenario: Line claim after line is closed
- **WHEN** a player claims line after the line prize has been resolved
- **THEN** the claim is rejected with a figure closed error

#### Scenario: Claims do not stop the draw
- **WHEN** a claim is pending and the host has not paused the game
- **THEN** the host can keep drawing balls

### Requirement: Claim validity
A claim SHALL be valid only if, at its recorded draw position, the figure is complete with drawn numbers and, for cards not held on paper, every number of the figure is marked. A line needs one full row; a bingo needs all 15 numbers. Cards held on paper do not require marks.

#### Scenario: Valid line claim
- **WHEN** a player claims line for a card with a row whose 5 numbers are drawn and marked
- **THEN** the claim is valid

#### Scenario: Complete but unmarked row
- **WHEN** a player claims line for a card whose row is fully drawn but one number is not marked
- **THEN** the claim is invalid

#### Scenario: Incomplete figure
- **WHEN** a player claims bingo for a card with 14 of 15 numbers drawn
- **THEN** the claim is invalid

#### Scenario: Valid physical card claim
- **WHEN** the host claims line for a card held on paper with a fully drawn row
- **THEN** the claim is valid without any marks

#### Scenario: Invalid claim has no effect on the game
- **WHEN** an invalid claim is submitted
- **THEN** it is recorded as rejected and no prize or game state changes
