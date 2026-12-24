# web/server-connection Specification

## Purpose

Defines how the web application reaches the bingo server: where the server is, how sessions are created and joined over HTTP, and how a device keeps an authenticated real-time connection to send commands and receive updates.

## Requirements

### Requirement: Server address
The web application SHALL use the server address configured when the site is built for every HTTP request and real-time connection. When no address is configured, it SHALL use the local development server address.

#### Scenario: Published site
- **WHEN** the site is built with the server address `https://bingo.example.com`
- **THEN** it creates and joins sessions at that address and opens its real-time connection with the secure WebSocket scheme of that address

#### Scenario: Local development
- **WHEN** the site runs without a configured server address
- **THEN** it uses the local development server

### Requirement: Session requests
The web application SHALL create and join sessions through the server's HTTP endpoints. A rejected request SHALL surface the server's error code. A server that cannot be reached SHALL surface a connection error instead.

#### Scenario: Wrong code
- **WHEN** a device tries to join with a game code that does not exist
- **THEN** the request fails with the invalid code error

#### Scenario: Server down
- **WHEN** a device tries to create a session while the server is unreachable
- **THEN** the request fails with a connection error

### Requirement: Authenticated connection
After obtaining a device token, the web application SHALL open a real-time connection and authenticate it with the token and the protocol version it was built with, before sending any command.

#### Scenario: Successful authentication
- **WHEN** a device connects with a valid token
- **THEN** it receives the initial session view and is connected

#### Scenario: Revoked token
- **WHEN** the server rejects the token as invalid
- **THEN** the connection ends without retrying and the device is told its access is no longer valid

#### Scenario: Outdated site
- **WHEN** the server rejects the connection because the protocol version is not supported
- **THEN** the connection ends without retrying and the device is asked to reload the site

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

### Requirement: Commands while disconnected
Commands SHALL NOT be queued while the device is disconnected. They SHALL fail immediately with a connection error.

#### Scenario: Marking while offline
- **WHEN** a player marks a number while the connection is down
- **THEN** the mark fails with a connection error and is not sent later

### Requirement: Reconnection
When an authenticated connection closes unexpectedly, the web application SHALL reconnect with the same token. It SHALL wait between attempts, starting at 1 second, doubling up to 30 seconds, and resetting after a successful connection. It SHALL also retry at once when the browser regains network access or the page becomes visible again.

#### Scenario: Wi-Fi drop
- **WHEN** a player's connection drops and the network comes back
- **THEN** the device reconnects with the same token and receives a fresh session view

#### Scenario: Server restart
- **WHEN** the server restarts while devices are connected
- **THEN** devices keep retrying with growing waits until the server is back, and then reconnect

### Requirement: Connection status
The web application SHALL expose whether the device is connecting, connected, reconnecting or disconnected for good, so screens can show it.

#### Scenario: Reconnecting
- **WHEN** the connection is lost and the device is waiting to retry
- **THEN** the connection status is reconnecting

### Requirement: Dead connection detection
When a connected device receives nothing from the server for 60 seconds, not even a heartbeat, the web application SHALL consider the connection lost, show it as reconnecting and reconnect.

#### Scenario: Network dies silently
- **WHEN** the TV's network drops without closing the connection
- **THEN** within about a minute the TV shows that it is reconnecting, and recovers the current game when the network is back
