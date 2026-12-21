## ADDED Requirements

### Requirement: Aborting a game
While a game is drawing or paused, the host SHALL be able to abort it. The aborted game SHALL go back to card selection with the same game number and the fresh state of a new game. Any line or bingo won in the aborted game SHALL be discarded and the game SHALL not count in the session's results. Players SHALL keep their cards and their paid marks, and the extra pot that joined the aborted game's pool SHALL be pending again for the repeated game.

#### Scenario: Aborting during the drawing
- **WHEN** the host aborts game 3 after 20 balls, with Ana and Luis paid
- **THEN** game 3 is in card selection with a full drum, and Ana and Luis still hold their cards and are still paid

#### Scenario: Line already won
- **WHEN** the host aborts game 3 after Ana's line was resolved as won
- **THEN** the line is open again, Ana's line prize is not recorded and the session results do not include game 3

#### Scenario: Extra pot returns
- **WHEN** the host aborts a game whose pool included an extra pot of 1.50 €
- **THEN** card selection shows an extra pot of 1.50 € for the repeated game

#### Scenario: Aborting outside play
- **WHEN** the host tries to abort a game that is in card selection or finished
- **THEN** the request is rejected with an invalid session state error
