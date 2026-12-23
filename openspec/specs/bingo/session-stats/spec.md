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
- **WHEN** the host changes the bingo winner of finished game 2
- **THEN** the record of game 2 includes the new winners, and no other record of game 2 exists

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

### Requirement: Balls needed per game
For each finished game, the system SHALL provide the number of balls that had been drawn when the line was won and when the bingo was won. For each figure, it SHALL be the number of balls drawn when the first of that figure's winning cards completed it, so it follows corrections of the winners. A game without line winners SHALL have no line count.

#### Scenario: Line at ball 18, bingo at ball 52
- **WHEN** a game's line winner completed its line with the 18th ball and its bingo winner completed the card with the 52nd ball
- **THEN** the game reports 18 balls for the line and 52 for the bingo

#### Scenario: Corrected bingo winner
- **WHEN** the host corrects a finished game whose bingo was claimed at ball 60 so that the winner is a card that was complete at ball 55
- **THEN** the game reports 55 balls for the bingo

### Requirement: Game highlights
The system SHALL provide, over the finished games of the session:
- the biggest prize pool and the average pool per game;
- the fastest game and the slowest game, by balls needed for the bingo, with their game number and ball count; ties SHALL go to the earlier game;
- the average balls needed for the line, over the games that had a line winner, and for the bingo.

#### Scenario: Three games
- **WHEN** a session has finished games needing 48, 61 and 48 balls for the bingo, with pools of 10.00 €, 14.00 € and 12.00 €
- **THEN** the fastest game is game 1 with 48 balls, the slowest is game 2 with 61 balls, the average for the bingo is 52.3 balls, the biggest pool is 14.00 € and the average pool is 12.00 €

### Requirement: Number frequencies
The system SHALL provide how many times each number from 1 to 90 was drawn over the finished games of the session, including numbers never drawn. Rankings of the most and least drawn numbers SHALL order ties by number, lowest first.

#### Scenario: Most drawn number
- **WHEN** number 7 was drawn in all 4 finished games and every other number in fewer
- **THEN** number 7 is first among the most drawn numbers with 4 draws

#### Scenario: Never drawn
- **WHEN** numbers 3 and 81 were never drawn in the session
- **THEN** number 3 is first among the least drawn numbers with 0 draws, followed by 81

### Requirement: Player highlights
For each player, the system SHALL provide:
- their biggest prize: the largest amount they won in one figure of one game, adding up the prizes of all their cards that won that figure;
- their best card: the card that won them the largest total amount, ties going to the lowest card number;
- their position in the ranking by amount won, where players with the same amount share the same position.

A player who won nothing SHALL have no biggest prize and no best card.

#### Scenario: Two cards win the same line
- **WHEN** Diego won a line with cards 4 and 7 for 1.00 € each, and later a bingo with card 4 for 6.00 €
- **THEN** Diego's biggest prize is 6.00 €, his best card is card 4 with 7.00 € won

#### Scenario: Shared position
- **WHEN** Ana and Luis have both won 5.00 € and nobody has won more
- **THEN** Ana and Luis are both in position 1 and the next player is in position 3

### Requirement: Figure leaders
The system SHALL provide the player with the most lines won and the player with the most bingos won. Ties SHALL go to the player who won the most money, then to the player who joined first. A figure nobody has won SHALL have no leader.

#### Scenario: Most lines
- **WHEN** Carmen won 3 lines and every other player fewer
- **THEN** Carmen is the line leader with 3 lines
