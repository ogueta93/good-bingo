## ADDED Requirements

### Requirement: Game highlights for the host
The host results SHALL show, besides the session totals, the biggest pool and the average pool per game, the fastest and the slowest game with their ball counts, and the average balls needed for the line and for the bingo.

#### Scenario: Game highlights
- **WHEN** the host opens the results after three games needing 48, 61 and 50 balls for the bingo
- **THEN** the results show game 1 as the fastest with 48 balls, game 2 as the slowest with 61 balls and the average balls for the bingo

### Requirement: Rankings for the host
The host results SHALL show the player ranking by amount won with each player's games, cards, spending, winnings, net balance, lines and bingos, including players who left; the 5 cards with the most prizes with their lines, bingos and amount won; and the 5 most and the 5 least drawn numbers with how many times.

#### Scenario: Player ranking
- **WHEN** the host opens the results after three games
- **THEN** the players are listed by amount won, each with games, cards, spent, won, net balance, lines and bingos

#### Scenario: Cards and numbers
- **WHEN** the host opens the results after some games
- **THEN** the results list the 5 cards with the most prizes and the 5 most and 5 least drawn numbers with their counts
