# bingo/draw Specification

## Purpose

Defines how balls from 1 to 90 are drawn during a game and how the ordered draw history is kept as the single source of truth for every card check.

## Requirements

### Requirement: Ball drawing without replacement
While the game is drawing and not paused, the host SHALL be able to draw the next ball. Each ball SHALL be a number from 1 to 90 chosen at random among the balls not yet drawn.

#### Scenario: Drawing a ball
- **WHEN** the host draws a ball with 30 balls already drawn
- **THEN** a number not among the 30 drawn balls is returned
- **AND** the number of drawn balls becomes 31

#### Scenario: No repeated balls
- **WHEN** all 90 balls are drawn
- **THEN** every number from 1 to 90 appears exactly once

#### Scenario: Drum is empty
- **WHEN** the host tries to draw after all 90 balls have been drawn
- **THEN** the draw is rejected with a drum empty error

#### Scenario: Drawing while paused
- **WHEN** the host tries to draw while the game is paused
- **THEN** the draw is rejected with a game paused error

#### Scenario: Drawing outside the drawing phase
- **WHEN** the host tries to draw while card selection is open or after the game has finished
- **THEN** the draw is rejected with an invalid session state error

### Requirement: Randomness source
Ball selection SHALL depend on an injected randomness source, so that production uses a cryptographically secure source and tests can use a deterministic one.

#### Scenario: Deterministic source reproduces a draw
- **WHEN** two games use the same deterministic randomness source
- **THEN** they draw the same balls in the same order

### Requirement: Draw history
The system SHALL keep the ordered history of drawn balls, where each ball has its draw position (1 for the first ball drawn).

#### Scenario: Querying the history
- **WHEN** balls 9, 22 and 47 have been drawn in that order
- **THEN** the history returns 9 at position 1, 22 at position 2 and 47 at position 3

#### Scenario: Checking whether a number was drawn
- **WHEN** the number 22 has been drawn
- **THEN** querying whether 22 was drawn returns true and querying an undrawn number returns false
