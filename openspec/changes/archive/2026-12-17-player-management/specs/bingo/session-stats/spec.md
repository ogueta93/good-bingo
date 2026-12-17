# Spec Delta

## MODIFIED Requirements

### Requirement: Game records
When a game finishes, the session SHALL keep a record of it with its number within the session, card price, prize pool, draw history, the cards that took part with their holders, the winners of each figure with their amounts, and the host share. A correction of the finished game SHALL replace its record.

#### Scenario: Record after a game
- **WHEN** the second game of a session finishes
- **THEN** the session holds a record for game 2 with its pool, draw history, participating cards, winners and host share

#### Scenario: Record after a correction
- **WHEN** the host adds a forgotten card to finished game 2 and changes its bingo winner
- **THEN** the record of game 2 includes that card, the new pool and the new winners, and no other record of game 2 exists

### Requirement: Player statistics
For each player, the system SHALL provide the number of games played, cards played, total spent on cards, lines won, bingos won, total amount won and net balance (won minus spent). Games a player sat out while resting SHALL NOT count. Players who left the session SHALL keep their statistics and be marked as left.

#### Scenario: Player balance
- **WHEN** a player played 2 games with 3 cards at 1.00 € each and won a line of 5.00 €
- **THEN** the player's total spent is 6.00 €, total won is 5.00 € and net balance is −1.00 €

#### Scenario: Resting game does not count
- **WHEN** a player rests during game 3 after playing games 1 and 2
- **THEN** the player's statistics report 2 games played

#### Scenario: Player who left
- **WHEN** a player who played 2 games leaves the session
- **THEN** the player statistics still list them with their 2 games, marked as left
