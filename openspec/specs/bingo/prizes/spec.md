# bingo/prizes Specification

## Purpose

Defines how the prize pool is computed from card sales and how it is distributed between line winners, bingo winners and the host, including ties and indivisible amounts.

## Requirements

### Requirement: Money representation
All amounts SHALL be exact integer amounts in cents. No amount SHALL be lost or created by any calculation: the sum of all prizes and the host share SHALL always equal the prize pool.

#### Scenario: Distribution adds up to the pool
- **WHEN** any game is settled
- **THEN** line prizes plus bingo prizes plus the host share equal the prize pool exactly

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
When rounding is off, the cents left over after splitting the line prize SHALL be added to the bingo prize. When rounding is on, they SHALL go to the extra pot of the next game.

#### Scenario: Indivisible line prize
- **WHEN** rounding is off, the line prize is 10.00 € and three cards win the line
- **THEN** each line winner receives 3.33 € and 0.01 € is added to the bingo prize

### Requirement: Bingo leftovers go to the host
When rounding is off, the cents left over after splitting the bingo prize SHALL be added to the host share. When rounding is on, they SHALL go to the extra pot of the next game.

#### Scenario: Indivisible bingo prize
- **WHEN** rounding is off, the bingo prize is 10.00 € and three cards win the bingo
- **THEN** each bingo winner receives 3.33 € and 0.01 € is added to the host share

### Requirement: Unclaimed line prize
Bingo can only be claimed once the line is resolved, so a game can only end without a line winner when the host corrects a finished game and leaves the line without winners. In that case the line prize SHALL be added to the bingo prize before splitting it.

#### Scenario: Bingo before any line
- **WHEN** the line prize is 20.00 €, the bingo prize is 70.00 € and the host corrects a finished game leaving the line without winners
- **THEN** the bingo winners split 90.00 €

### Requirement: Game prize pool
Each game SHALL have its own prize pool: the number of cards in the game multiplied by that game's card price, plus the game's extra pot. The cards in the game are those held by players marked as paid for that game when it starts drawing, counting pool cards and cards held on paper. Cards kept from a previous game SHALL be paid again in every game they are played.

#### Scenario: Pool from sold cards
- **WHEN** drawing starts with 37 cards held and a card price of 1.50 €
- **THEN** the prize pool is 55.50 €

#### Scenario: Extra pot joins the pool
- **WHEN** drawing starts with 4 paid cards at 0.37 € and an extra pot of 0.13 €
- **THEN** the prize pool is 1.61 € and the extra pot is emptied

#### Scenario: Kept cards are paid again
- **WHEN** a player keeps 4 cards from game 1 and game 2 starts drawing with a card price of 1.00 €
- **THEN** those 4 cards contribute 4.00 € to game 2's prize pool

#### Scenario: Unpaid players do not play
- **WHEN** drawing starts with 10 cards held, 3 of them by a player who has not paid, and a card price of 1.00 €
- **THEN** the prize pool is 7.00 €

### Requirement: Game settlement
When a game finishes, the system SHALL produce a settlement for that game listing each winning card with its player, figure and amount, plus the host share and the amount carried over to the next game's extra pot. Line and bingo amounts SHALL be computed from the game's final prize pool. A correction of the finished game SHALL replace its settlement.

#### Scenario: Settlement contents
- **WHEN** the game finishes with one line winner and one bingo winner
- **THEN** the settlement lists both winning cards with their players, figures and amounts, and the host share

#### Scenario: Corrected settlement
- **WHEN** the host corrects the winners of a finished game
- **THEN** the game's settlement is replaced by one computed with the corrected winners

### Requirement: Prize rounding
The session configuration SHALL include a rounding option, on by default for new sessions. With rounding on, the total each player receives for a figure SHALL be rounded down to a multiple of 5 cents, and everything not paid to winners because of the rounding or of indivisible splits SHALL be carried over to the extra pot of the next game. The host share SHALL NOT be rounded.

#### Scenario: Line and bingo rounded per player
- **WHEN** rounding is on, the pool is 1.61 € with 20 % for the line and 70 % for the bingo, and Ana with three cards and Bea with one card win both figures
- **THEN** Ana receives 0.20 € for the line and 0.80 € for the bingo, Bea 0.05 € and 0.25 €, the host share is 0.17 € and 0.14 € is carried over to the next game's extra pot

#### Scenario: Rounding off
- **WHEN** rounding is off
- **THEN** prizes are split to the cent as before and nothing is carried over

### Requirement: Extra pot
Each game SHALL have an extra pot that starts with the amount carried over from the previous game's settlement. During card selection the host SHALL be able to set it to any amount, including zero. When drawing starts, the extra pot SHALL be added to the prize pool and the same percentages SHALL apply to the whole pool.

#### Scenario: Carried over to the next game
- **WHEN** a game finishes with 0.14 € carried over and the host opens the next game
- **THEN** the new game's extra pot is 0.14 €

#### Scenario: Host changes the extra pot
- **WHEN** during card selection the host sets the extra pot to 1.50 €
- **THEN** the extra pot is 1.50 € and it joins the pool when the drawing starts

#### Scenario: Not after the drawing starts
- **WHEN** the host tries to change the extra pot while a game is drawing
- **THEN** the change is rejected
