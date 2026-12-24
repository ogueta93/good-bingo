## MODIFIED Requirements

### Requirement: Command requests
Each command SHALL be sent with a request id unique within the connection, and its result SHALL be the server's accepted or rejected reply for that id. A command whose reply does not arrive within 10 seconds, or whose connection closes first, SHALL fail with a connection error. A missing reply SHALL also be treated as a lost connection.

#### Scenario: Accepted command
- **WHEN** a player sends a quick pick and the server accepts it
- **THEN** the command completes successfully

#### Scenario: Rejected command
- **WHEN** a player reserves a card that another player holds
- **THEN** the command fails with the card unavailable error

#### Scenario: Connection lost while waiting
- **WHEN** the connection closes before the reply of a pending command arrives
- **THEN** that command fails with a connection error

## ADDED Requirements

### Requirement: Dead connection detection
When a connected device receives nothing from the server for 60 seconds, not even a heartbeat, the web application SHALL consider the connection lost, show it as reconnecting and reconnect.

#### Scenario: Network dies silently
- **WHEN** the TV's network drops without closing the connection
- **THEN** within about a minute the TV shows that it is reconnecting, and recovers the current game when the network is back
