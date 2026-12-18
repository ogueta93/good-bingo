# bingo/prizes Specification

## Purpose

Defines how the prize pool is computed from card sales and how it is distributed between line winners, bingo winners and the host, including ties and indivisible amounts.

## Requirements

### Requirement: Money representation
All amounts SHALL be exact integer amounts in cents. No amount SHALL be lost or created by any calculation: the sum of all prizes and the host share SHALL always equal the prize pool.

#### Scenario: Distribution adds up to the pool
- **WHEN** any game is settled
- **THEN** line prizes plus bingo prizes plus the host share equal the prize pool exactly

### Requirement: Prize pool
Each game SHALL have its own prize pool: the number of cards in the game multiplied by that game's card price. The cards in the game are those held by players who are not resting when it starts drawing, counting pool cards and cards held on paper, plus every card added later through late registration or correction. Cards kept from a previous game SHALL be paid again in every game they are played.

#### Scenario: Pool from sold cards
- **WHEN** drawing starts with 37 cards held and a card price of 1.50 €
- **THEN** the prize pool is 55.50 €

#### Scenario: Kept cards are paid again
- **WHEN** a player keeps 4 cards from game 1 and game 2 starts drawing with a card price of 1.00 €
- **THEN** those 4 cards contribute 4.00 € to game 2's prize pool

#### Scenario: Resting players do not pay
- **WHEN** drawing starts with 10 cards held, 3 of them by a resting player, and a card price of 1.00 €
- **THEN** the prize pool is 7.00 €

#### Scenario: Late card raises the pool
- **WHEN** the host registers a forgotten paper card while a game with a 20.00 € pool and a 1.00 € card price is paused
- **THEN** the prize pool becomes 21.00 €

### Requirement: Prize distribution
The line prize and bingo prize SHALL be the host-configured whole percentages of the pool, rounded down to the cent. The host share SHALL be the rest of the pool.

#### Scenario: Percentages applied
- **WHEN** the pool is 100.00 € with 20% for line and 70% for bingo
- **THEN** the line prize is 20.00 €, the bingo prize is 70.00 € and the host share is 10.00 €

#### Scenario: Rounding goes to the host
- **WHEN** the pool is 10.01 € with 50% for line and 50% for bingo
- **THEN** the line prize is 5.00 €, the bingo prize is 5.00 € and the host share is 0.01 €

### Requirement: Tie splitting
A figure's prize SHALL be split equally between its winning cards, rounding each share down to the cent. A player with several winning cards SHALL receive one share per card.

#### Scenario: Line split between two cards
- **WHEN** the line prize is 20.00 € and two cards win the line
- **THEN** each winning card receives 10.00 €

### Requirement: Line leftovers go to the bingo prize
The cents left over after splitting the line prize SHALL be added to the bingo prize.

#### Scenario: Indivisible line prize
- **WHEN** the line prize is 10.00 € and three cards win the line
- **THEN** each line winner receives 3.33 € and 0.01 € is added to the bingo prize

### Requirement: Bingo leftovers go to the host
The cents left over after splitting the bingo prize SHALL be added to the host share.

#### Scenario: Indivisible bingo prize
- **WHEN** the bingo prize is 10.00 € and three cards win the bingo
- **THEN** each bingo winner receives 3.33 € and 0.01 € is added to the host share

### Requirement: Unclaimed line prize
Bingo can only be claimed once the line is resolved, so a game can only end without a line winner when the host corrects a finished game and leaves the line without winners. In that case the line prize SHALL be added to the bingo prize before splitting it.

#### Scenario: Bingo before any line
- **WHEN** the line prize is 20.00 €, the bingo prize is 70.00 € and the host corrects a finished game leaving the line without winners
- **THEN** the bingo winners split 90.00 €

### Requirement: Settlement
When a game finishes, the system SHALL produce a settlement for that game listing each winning card with its player, figure and amount, plus the host share. Line and bingo amounts SHALL be computed from the game's final prize pool, including cards added after the line was resolved. A correction of the finished game SHALL replace its settlement.

#### Scenario: Settlement contents
- **WHEN** the game finishes with one line winner and one bingo winner
- **THEN** the settlement lists both winning cards with their players, figures and amounts, and the host share

#### Scenario: Line paid with the final pool
- **WHEN** the line is resolved with a 20.00 € pool, a late card raises the pool to 21.00 € and the game finishes
- **THEN** the line prize is computed from 21.00 €

#### Scenario: Corrected settlement
- **WHEN** the host corrects the winners of a finished game
- **THEN** the game's settlement is replaced by one computed with the corrected winners
