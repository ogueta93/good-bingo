## ADDED Requirements

### Requirement: Session closed notice

When the host closes the session, every player's phone SHALL show a floating notice saying the session has ended. When the session has a gala, the notice SHALL invite the player to watch the awards gala on the TV. The notice SHALL stay until the player closes it, and the player SHALL still be able to see their results.

#### Scenario: Closing with a gala
- **WHEN** the host closes a session with finished games
- **THEN** each player's phone shows a notice that the session has ended and the awards gala begins on the TV, until the player closes it

#### Scenario: Closing without a gala
- **WHEN** the host closes a session before any game finished
- **THEN** each player's phone shows a notice that the session has ended, without mentioning the gala
