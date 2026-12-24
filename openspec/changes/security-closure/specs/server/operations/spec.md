## MODIFIED Requirements

### Requirement: Cross-origin access
The server SHALL accept HTTP requests and WebSocket connections only from the configured frontend origins, so a frontend served from another domain, such as GitHub Pages, can use it. The server SHALL NOT start with an unencrypted `http://` origin that is not the same machine, unless insecure use is explicitly allowed for a private network.

#### Scenario: Frontend on GitHub Pages
- **WHEN** the allowed origins include the GitHub Pages address and the frontend calls the server from there
- **THEN** the request is accepted

#### Scenario: Unknown origin
- **WHEN** a WebSocket connection comes from an origin that is not allowed
- **THEN** the connection is rejected

#### Scenario: Unencrypted origin
- **WHEN** the server starts with the allowed origin `http://bingo.example.com` and insecure use is not allowed
- **THEN** it stops with an error that names the variable and explains that HTTPS is needed

### Requirement: Resource limits
When the maximum number of active sessions is reached, the server SHALL make room for a new one by deleting a session without connections for 5 minutes that no player ever joined, or for 1 hour otherwise, and SHALL reject the creation when there is none. It SHALL also reject new device joins when a session reaches its maximum number of devices, reject session creation from a client address that already created the configured number of sessions in the last hour (20 by default), and close connections that send messages larger than 64 KB.

#### Scenario: Server full
- **WHEN** the maximum number of active sessions is reached, all of them in use, and a device creates a session
- **THEN** the request is rejected with a server full error

#### Scenario: Oversized message
- **WHEN** a device sends a message larger than 64 KB
- **THEN** the server closes that connection

#### Scenario: One address filling the server
- **WHEN** an address that created 20 sessions in the last hour creates another
- **THEN** the request is rejected with a rate limited error and other addresses can still create sessions

#### Scenario: Server full of abandoned sessions
- **WHEN** the server is full of sessions that nobody joined and that have had no connections for 5 minutes
- **THEN** a new session is created in the place of one of them

### Requirement: Container deployment
The repository SHALL provide a container image definition and a compose file that build and run the server with its database stored in a persistent volume and its configuration passed through environment variables. The compose file SHALL include a proxy that serves it over HTTPS with an automatic certificate and SHALL NOT expose the unencrypted server to other machines. It SHALL refuse to start without the allowed origins and the storage key.

#### Scenario: Deploying on a VPS
- **WHEN** someone clones the repository on a VPS, sets its domain, the allowed origins and the storage key, and starts the compose file
- **THEN** the server is reachable over HTTPS at its domain and keeps its sessions across container restarts

#### Scenario: Unencrypted access from outside
- **WHEN** another machine connects to port 8080 of that VPS
- **THEN** it gets no answer

## ADDED Requirements

### Requirement: Command rate per device
The server SHALL accept from each device bursts of up to 100 commands and 5 per second after that, counting all its connections together. Commands beyond that SHALL be answered with a rate limited error and SHALL NOT change or store anything.

#### Scenario: Flooding with marks
- **WHEN** a player's device sends 1,000 marks at once
- **THEN** about 100 are accepted, the rest are rejected as rate limited, and the other devices keep playing normally

### Requirement: Unidentified connections
The server SHALL refuse a new connection when its client address already has 50 connections that have not authenticated yet, or when there are 1,000 in total.

#### Scenario: Holding connections open
- **WHEN** an address keeps 50 connections open without authenticating and opens another
- **THEN** the new one is refused, and devices at other addresses can still connect
