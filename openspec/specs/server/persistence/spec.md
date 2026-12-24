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
When the server starts, it SHALL restore every stored session to the exact state it had before stopping, including cards, reservations, drawn balls, marks, claims, game records, codes and device tokens. A stored session that cannot be read or replayed SHALL be reported in the log and skipped without preventing the server from starting or the others from being restored. Auto-draw SHALL be off in restored sessions.

#### Scenario: Server restarts mid-game
- **WHEN** the server restarts during a game with 40 balls drawn
- **THEN** devices reconnect with their tokens and see the same 40 balls, cards, marks and claims
- **AND** auto-draw is off until a host switches it on again

#### Scenario: One unreadable session
- **WHEN** the server starts with three stored sessions and one has a record it cannot read
- **THEN** the server starts and restores the other two

### Requirement: Inactive session cleanup
A session with no accepted command and no connected device for the configured inactivity time (6 hours by default) SHALL be deleted from memory and storage. A session that no player has ever joined SHALL be deleted after 2 hours without commands or connections, or after the configured time if it is shorter.

#### Scenario: Abandoned session
- **WHEN** a session has had no commands and no connections for 6 hours
- **THEN** it is deleted and its game code and tokens are rejected afterwards

#### Scenario: Connected display keeps a session alive
- **WHEN** a display stays connected to a session for 7 hours without commands
- **THEN** the session is not deleted for inactivity

#### Scenario: Session nobody used
- **WHEN** a session was created, no player joined it and it has had no connections for 2 hours
- **THEN** it is deleted

### Requirement: Closed session retention
A closed session SHALL be kept for the configured retention time (24 hours by default) so its statistics can be consulted, and then deleted from memory and storage.

#### Scenario: Statistics after closing
- **WHEN** a session was closed 2 hours ago
- **THEN** its devices can still reconnect and see the final statistics

#### Scenario: Retention expired
- **WHEN** a session was closed 25 hours ago
- **THEN** it has been deleted

### Requirement: Unrecoverable storage stops the session
When a command cannot be stored and the session cannot be reloaded from storage either, the server SHALL close the session's connections and stop running it, without drawing or storing anything else. The stored session SHALL be restored on the next start.

#### Scenario: Storage fails during automatic drawing
- **WHEN** storage stops working during automatic drawing and the session cannot be reloaded
- **THEN** devices are disconnected and no more balls are drawn or stored for that session

### Requirement: Encryption at rest
When a storage key is configured, the server SHALL store every session record encrypted, so the database file reveals no host code, link code or nickname without the key. A key shorter than 32 characters SHALL stop the server at startup. Records stored before the key was configured SHALL still be readable. A record that the key cannot decrypt, or that was altered, SHALL be treated as unreadable. The database file SHALL be readable only by the user that runs the server.

#### Scenario: Stolen backup
- **WHEN** someone gets a copy of the database file without the key
- **THEN** they cannot read the host code of any session

#### Scenario: Restart with the same key
- **WHEN** the server restarts with the same storage key
- **THEN** every session is restored

#### Scenario: Turning encryption on
- **WHEN** the server restarts with a storage key for the first time
- **THEN** the sessions stored before are restored and their new records are encrypted
