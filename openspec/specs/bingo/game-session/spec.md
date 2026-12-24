# bingo/game-session Specification

## Purpose

Defines a game session: the host's configuration, the players who join it, and the sequence of games played in it, with the lifecycle states that determine which operations are allowed at each moment.

## Requirements

### Requirement: Session creation
The host SHALL create a game session with a card price greater than zero, whole line and bingo percentages whose sum is at most 100, and a number of series of at least 1. Creating the session SHALL generate its card pool and open card selection for its first game.

#### Scenario: Valid configuration
- **WHEN** the host creates a session with price 1.00 €, line 20%, bingo 70% and 20 series
- **THEN** the session is created with a pool of 120 cards and the first game in card selection

#### Scenario: Percentages above 100
- **WHEN** the host sets line 40% and bingo 70%
- **THEN** the session is rejected with an invalid distribution error

#### Scenario: Zero price
- **WHEN** the host sets a card price of 0
- **THEN** the session is rejected with an invalid price error

#### Scenario: Zero series
- **WHEN** the host sets 0 series
- **THEN** the session is rejected with an invalid series count error

### Requirement: Configuration changes between games
The host SHALL be able to change the card price and the prize percentages only while card selection is open. The new values SHALL apply to the upcoming game and not to finished games.

#### Scenario: Changing price during card selection
- **WHEN** the host changes the card price while card selection is open
- **THEN** the upcoming game uses the new price and earlier games keep their original price

#### Scenario: Changing price during a game
- **WHEN** the host tries to change the card price while a game is drawing
- **THEN** the change is rejected with an invalid session state error

### Requirement: Players joining
Players SHALL be able to join the session at any time until it is closed, each with a unique player identity within the session. A player who joins while a game is drawing SHALL take part from the next game, unless the host registers a physical card for them in the current game through late registration.

#### Scenario: Joining during card selection
- **WHEN** a player joins while card selection is open
- **THEN** the player is added to the session and can select cards for the upcoming game

#### Scenario: Joining during a game
- **WHEN** a player joins while a game is drawing
- **THEN** the player is added to the session but does not take part in the current game

#### Scenario: Late registration of a new player
- **WHEN** the host adds a player while the game is paused and registers a physical card for them
- **THEN** that card takes part in the current game

### Requirement: Game lifecycle
Each game SHALL move through card selection, drawing and finished, in that order. Drawing SHALL have a paused sub-state. Operations not allowed in the current state SHALL be rejected with an invalid session state error.

#### Scenario: Starting the draw
- **WHEN** the host starts drawing with at least one card held by a player who is not resting
- **THEN** card selection closes, the game's prize pool is fixed and the game is drawing

#### Scenario: Starting the draw without cards
- **WHEN** the host tries to start drawing with no card held by any player who is not resting
- **THEN** the request is rejected with a no cards sold error

#### Scenario: Finishing a game
- **WHEN** the bingo of the current game is resolved
- **THEN** the game is finished

### Requirement: Fresh state for every game
Every game SHALL start with all 90 balls in the drum, no marks, no claims and both line and bingo open. Card reservations are the only state carried over from the previous game.

#### Scenario: Next game starts clean
- **WHEN** the host opens card selection for the next game
- **THEN** the drum is full, all marks and claims are cleared and players keep their cards

### Requirement: Next game
After a game finishes, the host SHALL be able to open card selection for the next game of the session.

#### Scenario: Opening the next game
- **WHEN** the host opens the next game after a finished game
- **THEN** a new game is created in card selection with the session's current configuration

#### Scenario: Opening the next game too early
- **WHEN** the host tries to open the next game while the current game is drawing
- **THEN** the request is rejected with an invalid session state error

### Requirement: Drum empty
If all 90 balls have been drawn, the drum SHALL stay empty and the host SHALL still be able to resolve pending claims until the bingo is resolved.

#### Scenario: Drum empty with pending bingo claims
- **WHEN** all balls have been drawn and bingo claims are pending
- **THEN** the host can resolve the bingo

### Requirement: Closing the session
The host SHALL be able to close the session when no game is drawing, in one of two ways: a plain close, or a close with the awards gala. The close with the gala SHALL be allowed only when at least one game has finished. After closing, only read operations SHALL be allowed.

#### Scenario: Closing after a finished game
- **WHEN** the host closes the session after a game has finished
- **THEN** the session is closed and its statistics remain available

#### Scenario: Closing during a game
- **WHEN** the host tries to close the session while a game is drawing
- **THEN** the request is rejected with an invalid session state error

#### Scenario: Gala without a finished game
- **WHEN** the host tries to close the session with the gala before any game has finished
- **THEN** the request is rejected with an invalid session state error and the session stays open

### Requirement: Session currency
Each session SHALL have a currency, euro, US dollar or pound sterling, chosen when it is created and euro when none is chosen. The host SHALL be able to change it together with the other settings while card selection is open. The currency only names the unit of every amount; it SHALL NOT change any amount.

#### Scenario: Game in pounds
- **WHEN** the host creates a session in pounds with a card price of 1.50
- **THEN** the session's prices, pool and prizes are in pounds

#### Scenario: Changing the currency after drawing started
- **WHEN** the host changes the currency while the game is drawing
- **THEN** the request is rejected with an invalid session state error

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
