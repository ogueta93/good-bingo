# bingo/claims Specification

## Purpose

Defines how players mark numbers on their cards, how line and bingo progress is reported, and how line and bingo claims are submitted, validated and arbitrated by the host.

## Requirements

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

### Requirement: Line and bingo progress
The system SHALL report, for each card and for each player, the line progress and bingo progress as whole percentages based on drawn numbers, regardless of marks. A player's progress SHALL be that of their best card.

#### Scenario: Card line progress
- **WHEN** the most complete row of a card has 4 of its 5 numbers drawn
- **THEN** the card's line progress is 80%

#### Scenario: Card bingo progress
- **WHEN** 9 of a card's 15 numbers have been drawn
- **THEN** the card's bingo progress is 60%

#### Scenario: Player progress uses the best card
- **WHEN** a player holds cards with line progress 40% and 80%
- **THEN** the player's line progress is 80%

#### Scenario: Complete figure does not award a prize
- **WHEN** a card reaches 100% line or bingo progress and nobody claims
- **THEN** no prize is awarded

### Requirement: Win probability
While a game is drawing, the system SHALL estimate for each participating player the probability of winning the line (while it is open) and the bingo, from the drawn balls, the remaining balls and all cards in play. A player's probability counts any of their cards finishing the figure first, with ties shared equally.

#### Scenario: Probabilities add up to 100%
- **WHEN** the probabilities of all players are estimated for an open figure
- **THEN** their sum is 100%

#### Scenario: More cards, higher probability
- **WHEN** no ball has been drawn and one player holds 24 of 100 cards in play
- **THEN** that player's probability of winning the bingo is approximately 24%

#### Scenario: Only one card has completed the figure
- **WHEN** exactly one card in play has completed the line
- **THEN** its player's line probability is 100% and every other player's is 0%

#### Scenario: Several cards completed the figure
- **WHEN** two cards held by different players have completed the bingo
- **THEN** each of those players has a bingo probability of 50%

#### Scenario: Probability is recomputed after each ball
- **WHEN** a ball is drawn
- **THEN** the probabilities are estimated again with the updated drum

#### Scenario: Resolved line has no probability
- **WHEN** the line has been resolved
- **THEN** only bingo probabilities are reported

#### Scenario: Probability does not award prizes
- **WHEN** a player's probability reaches 100% and the player does not claim
- **THEN** no prize is awarded and another player may still win by claiming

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

### Requirement: Pausing for arbitration
The host SHALL be able to pause and resume the game at any time during the drawing phase. While paused, no ball SHALL be drawn and pending claims SHALL be arbitrated.

#### Scenario: Host pauses the game
- **WHEN** the host pauses the game
- **THEN** further draws are rejected until the host resumes

### Requirement: Host arbitration
While the game is paused, the host SHALL resolve the pending valid claims of a figure by choosing one or more of them as winners. The system SHALL suggest as winners the valid claims with the earliest draw position. Only valid claims SHALL be selectable.

#### Scenario: Earlier claim is suggested
- **WHEN** Diego's valid line claim was made at draw position 9 and Alejandro's at draw position 10
- **THEN** the system suggests Diego's claim as the only winner

#### Scenario: Claims at the same ball are suggested together
- **WHEN** two valid line claims were made at the same draw position
- **THEN** the system suggests both claims as winners

#### Scenario: Host chooses winners
- **WHEN** the host selects one or more valid claims as winners of a figure
- **THEN** the figure is resolved with those winners and the remaining pending claims of that figure are discarded

#### Scenario: Selecting an invalid claim
- **WHEN** the host selects an invalid claim as winner
- **THEN** the resolution is rejected with an invalid claim error

### Requirement: Figure closing
Resolving the line SHALL close it for the rest of the game. Resolving the bingo SHALL close both figures and finish the game.

#### Scenario: Line resolved
- **WHEN** the host resolves the line
- **THEN** no further line claims are accepted and the game can be resumed

#### Scenario: Bingo resolved
- **WHEN** the host resolves the bingo
- **THEN** the game finishes
