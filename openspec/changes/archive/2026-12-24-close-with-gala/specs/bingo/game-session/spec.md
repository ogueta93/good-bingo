## MODIFIED Requirements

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
