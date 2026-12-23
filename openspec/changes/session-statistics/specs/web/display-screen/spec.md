## ADDED Requirements

### Requirement: Statistics alternate with the player list
While card selection is open and at least one game of the session has finished, the box that lists the players SHALL alternate every 10 seconds with a session statistics box, starting with the player list. Before the first game finishes, the player list SHALL stay without alternating. With reduced motion, the boxes SHALL switch without animation.

#### Scenario: Second game card selection
- **WHEN** the first game has finished and the host opens the next game
- **THEN** the display shows the player list, after 10 seconds the statistics box, and after 10 more seconds the player list again

#### Scenario: First game
- **WHEN** card selection is open for the first game of the session
- **THEN** the display shows only the player list

### Requirement: Session statistics on the display
The statistics box SHALL show the games played and the total paid in prizes; a podium of up to 3 players who won the most money with their amounts, leaving out players who won nothing; the fastest and the slowest game with their numbers and the balls needed for the bingo; the player with the most lines and the player with the most bingos; and the 5 most and 5 least drawn numbers as balls with how many times. It SHALL never show the host's share.

#### Scenario: Statistics after two games
- **WHEN** two games have finished and the statistics box is shown
- **THEN** it shows 2 games, the total paid in prizes, the podium, the fastest and slowest games, the line and bingo leaders, and the 5 most and 5 least drawn numbers

#### Scenario: Only one winner so far
- **WHEN** only Carmen has won money in the session
- **THEN** the podium shows only Carmen
