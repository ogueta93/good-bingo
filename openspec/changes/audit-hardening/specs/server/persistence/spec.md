## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Unrecoverable storage stops the session
When a command cannot be stored and the session cannot be reloaded from storage either, the server SHALL close the session's connections and stop running it, without drawing or storing anything else. The stored session SHALL be restored on the next start.

#### Scenario: Storage fails during automatic drawing
- **WHEN** storage stops working during automatic drawing and the session cannot be reloaded
- **THEN** devices are disconnected and no more balls are drawn or stored for that session
