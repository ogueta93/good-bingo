# Spec Delta

## MODIFIED Requirements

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
