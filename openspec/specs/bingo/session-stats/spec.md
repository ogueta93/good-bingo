# bingo/session-stats Specification

## Purpose

Records the results of every game in a session and derives card, player and session statistics from them, so the host can show rankings such as the most awarded card at any time and when the session ends.

## Requirements

### Requirement: Game records
When a game finishes, the session SHALL keep a record of it with its number within the session, card price, prize pool, draw history, the cards that took part with their holders, the winners of each figure with their amounts, and the host share. A correction of the finished game SHALL replace its record.

#### Scenario: Record after a game
- **WHEN** the second game of a session finishes
- **THEN** the session holds a record for game 2 with its pool, draw history, participating cards, winners and host share

#### Scenario: Record after a correction
- **WHEN** the host adds a forgotten card to finished game 2 and changes its bingo winner
- **THEN** the record of game 2 includes that card, the new pool and the new winners, and no other record of game 2 exists

### Requirement: Card statistics
For each card of the session, the system SHALL provide the number of games it was played in, lines won, bingos won and total amount won. Statistics SHALL include games played while the card was held by different players and SHALL survive the card being released.

#### Scenario: Card played by two players
- **WHEN** a card wins a line held by one player, is released, and wins a bingo held by another player
- **THEN** the card's statistics show 1 line won, 1 bingo won and the sum of both amounts

#### Scenario: Re-registered physical card keeps statistics
- **WHEN** a physical card that won a bingo is released and later registered again
- **THEN** its statistics still include that bingo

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

### Requirement: Session statistics
The system SHALL provide session totals: games played, total prize pools, total paid in prizes and total host share.

#### Scenario: Session totals
- **WHEN** a session has finished 3 games
- **THEN** the session totals report 3 games and the sums of their pools, prizes and host shares

### Requirement: Rankings
The system SHALL provide card and player rankings by number of prizes won and by amount won. Ties SHALL be ordered by card or player identifier so rankings are deterministic.

#### Scenario: Most awarded card
- **WHEN** card 17 won 3 prizes and every other card won fewer
- **THEN** card 17 is first in the ranking by number of prizes won

#### Scenario: Tied cards
- **WHEN** cards 4 and 12 both won 2 prizes for the same amount
- **THEN** card 4 is ranked before card 12

### Requirement: Statistics availability
Statistics SHALL be available at any moment of the session, including after it is closed, and SHALL only include finished games.

#### Scenario: Statistics during a game
- **WHEN** statistics are requested while the third game is drawing
- **THEN** they include only the first two games
