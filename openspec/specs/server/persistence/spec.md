# server/persistence Specification

## Purpose

Defines how sessions survive a server restart and how stored sessions are removed automatically so the server does not accumulate data.

## Requirements

### Requirement: Durable commands
Every accepted command that changes a session SHALL be stored durably before its acceptance is sent to any device. Rejected commands SHALL NOT be stored.

#### Scenario: Crash after a draw
- **WHEN** a ball is drawn, devices receive it and the server crashes immediately after
- **THEN** the ball is part of the session after the server restarts

### Requirement: Restoring sessions after restart
When the server starts, it SHALL restore every stored session to the exact state it had before stopping, including cards, reservations, drawn balls, marks, claims, game records, codes and device tokens. Auto-draw SHALL be off in restored sessions.

#### Scenario: Server restarts mid-game
- **WHEN** the server restarts during a game with 40 balls drawn
- **THEN** devices reconnect with their tokens and see the same 40 balls, cards, marks and claims
- **AND** auto-draw is off until a host switches it on again

### Requirement: Inactive session cleanup
A session with no accepted command and no connected device for the configured inactivity time (6 hours by default) SHALL be deleted from memory and storage.

#### Scenario: Abandoned session
- **WHEN** a session has had no commands and no connections for 6 hours
- **THEN** it is deleted and its game code and tokens are rejected afterwards

#### Scenario: Connected display keeps a session alive
- **WHEN** a display stays connected to a session for 7 hours without commands
- **THEN** the session is not deleted for inactivity

### Requirement: Closed session retention
A closed session SHALL be kept for the configured retention time (24 hours by default) so its statistics can be consulted, and then deleted from memory and storage.

#### Scenario: Statistics after closing
- **WHEN** a session was closed 2 hours ago
- **THEN** its devices can still reconnect and see the final statistics

#### Scenario: Retention expired
- **WHEN** a session was closed 25 hours ago
- **THEN** it has been deleted
