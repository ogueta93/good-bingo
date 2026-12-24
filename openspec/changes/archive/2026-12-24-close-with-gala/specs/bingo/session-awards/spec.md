## MODIFIED Requirements

### Requirement: Gala drawn when the session closes

When the host closes the session with the gala, which needs at least one finished game, the system SHALL draw the gala:
- up to 8 awards chosen at random among the awards that have a winner, in a random order; when fewer than 8 have a winner, all of them;
- a podium of up to 3 players by amount won, leaving out players who won nothing, ordered as the session's player ranking by amount won.

The gala SHALL be fixed when it is drawn: every screen, including those that connect later, and the session restored after a server restart SHALL show the same awards in the same order. A session closed with the plain close SHALL have no gala, however many games finished.

#### Scenario: Eight of many
- **WHEN** the host closes with the gala a session where 14 awards have a winner
- **THEN** the gala has 8 of those 14 awards, chosen at random

#### Scenario: Fewer than eight
- **WHEN** the host closes with the gala a session where 5 awards have a winner
- **THEN** the gala has those 5 awards

#### Scenario: Awards without a winner never drawn
- **WHEN** nobody made a wrong claim
- **THEN** Pinocho is never part of the gala

#### Scenario: Same gala after restart
- **WHEN** the server restarts after the session was closed
- **THEN** the restored session has the same gala awards in the same order

#### Scenario: Plain close
- **WHEN** the host closes a session with three finished games using the plain close
- **THEN** the session has no gala

#### Scenario: Closing before any game finished
- **WHEN** the host closes a session before any game has finished
- **THEN** the session has no gala
