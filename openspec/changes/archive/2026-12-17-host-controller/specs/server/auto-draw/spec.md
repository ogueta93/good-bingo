## ADDED Requirements

### Requirement: A claim pauses automatic drawing
When a player or a host claims a figure while the game is drawing with auto-draw on, the server SHALL pause the game in the same step, so no further ball is drawn until a host resumes. Auto-draw SHALL stay on with its interval, and the countdown SHALL restart from the full interval on resume. With auto-draw off, a claim SHALL NOT pause the game.

#### Scenario: Claim during auto-draw
- **WHEN** auto-draw is on and a player claims line
- **THEN** the claim is recorded, the game is paused and every device is told both

#### Scenario: Claim during manual drawing
- **WHEN** auto-draw is off and a player claims line
- **THEN** the claim is recorded and the host can keep drawing balls

#### Scenario: Claims at the same ball
- **WHEN** a claim paused the game and another player claims bingo at the same ball
- **THEN** the second claim is recorded too and the game stays paused
