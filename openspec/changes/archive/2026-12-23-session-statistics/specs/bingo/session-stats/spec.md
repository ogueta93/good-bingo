## ADDED Requirements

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
