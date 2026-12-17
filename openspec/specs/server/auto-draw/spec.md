# server/auto-draw Specification

## Purpose

Defines how balls are drawn during a game on the server: manually by a host controller, or automatically at an interval the host controls.

## Requirements

### Requirement: Manual drawing
A host controller SHALL be able to draw the next ball at any moment the game is drawing, whether automatic drawing is on or off.

#### Scenario: Manual draw with auto-draw on
- **WHEN** auto-draw is on and the host draws a ball manually
- **THEN** the ball is drawn and the automatic countdown restarts from the full interval

### Requirement: Automatic drawing
A host controller SHALL be able to switch automatic drawing on with an interval between 3 and 60 seconds, and switch it off. While on and the game is drawing, the server SHALL draw a ball each time the interval elapses.

#### Scenario: Auto-draw on
- **WHEN** the host switches auto-draw on with a 5-second interval
- **THEN** a new ball is drawn every 5 seconds

#### Scenario: Interval out of range
- **WHEN** the host sets an interval of 2 or 61 seconds
- **THEN** the command is rejected with an invalid interval error

#### Scenario: Auto-draw off
- **WHEN** the host switches auto-draw off
- **THEN** no further balls are drawn until a host draws manually or switches it on again

### Requirement: Pausing suspends automatic drawing
While the game is paused, no automatic draw SHALL happen. When the game is resumed with auto-draw on, the countdown SHALL restart from the full interval.

#### Scenario: Pause during auto-draw
- **WHEN** auto-draw is on and the host pauses the game
- **THEN** no ball is drawn until the game is resumed

### Requirement: Automatic drawing ends with the game
Auto-draw SHALL switch off when the drum is empty or the game finishes, and every new game SHALL start with auto-draw off.

#### Scenario: Next game
- **WHEN** the host opens the next game after a game with auto-draw on
- **THEN** auto-draw is off in the new game

### Requirement: Auto-draw visibility
Every view SHALL include whether auto-draw is on, its interval and the time of the next automatic draw.

#### Scenario: Display shows the countdown
- **WHEN** auto-draw is on
- **THEN** displays receive the time of the next automatic draw
