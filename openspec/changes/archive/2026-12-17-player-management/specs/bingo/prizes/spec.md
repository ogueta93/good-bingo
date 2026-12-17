# Spec Delta

## MODIFIED Requirements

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
