# server/operations Specification

## Purpose

Defines how the server is configured, protected against abuse, monitored and deployed, so that anyone can run it on their own machine or VPS and serve the site from the same address or from another.

## Requirements

### Requirement: Configuration from the environment
The server SHALL read its configuration from environment variables with documented defaults: listen address, database file path, allowed frontend origins, inactivity time, closed session retention, maximum active sessions, maximum devices per session and maximum sessions created per client address and hour. An invalid value SHALL stop the server at startup with a message naming the variable.

#### Scenario: Defaults
- **WHEN** the server starts with no configuration variables
- **THEN** it listens on port 8080 with its default values

#### Scenario: Invalid value
- **WHEN** the maximum active sessions variable is set to "many"
- **THEN** the server does not start and reports the invalid variable

### Requirement: Cross-origin access
The server SHALL accept HTTP requests and WebSocket connections only from the configured frontend origins, so a frontend served from another domain can use it. The server SHALL NOT start with an unencrypted `http://` origin that is not the same machine, unless insecure use is explicitly allowed for a private network.

#### Scenario: Frontend on another domain
- **WHEN** the allowed origins include the address of the site and the frontend calls the server from there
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

### Requirement: Health endpoint
The server SHALL expose a health endpoint that answers successfully when the server and its storage are working, and with an error otherwise.

#### Scenario: Healthy server
- **WHEN** a monitor calls the health endpoint and storage is reachable
- **THEN** it receives a success response

### Requirement: Private data stays out of logs
Logs SHALL NOT contain host codes or device tokens.

#### Scenario: Join is logged
- **WHEN** a host controller joins a session
- **THEN** the log entry identifies the session without including the host code or the token

### Requirement: Container deployment
The repository SHALL provide a container image definition and a compose file that build and run the server with its database stored in a persistent volume and its configuration passed through environment variables. The compose file SHALL include a web server that serves the site and the server at one address over HTTPS with an automatic certificate and SHALL NOT expose the unencrypted server to other machines. It SHALL refuse to start without the domain and the storage key.

#### Scenario: Deploying on a VPS
- **WHEN** someone clones the repository on a VPS, sets its domain and the storage key, and starts the compose file
- **THEN** the site and the server are reachable over HTTPS at that domain, and the server keeps its sessions across container restarts

#### Scenario: Unencrypted access from outside
- **WHEN** another machine connects to port 8080 of that VPS
- **THEN** it gets no answer

### Requirement: Connections per device
A device token SHALL keep at most 10 open connections. When another one opens, the server SHALL close the oldest.

#### Scenario: Eleventh connection
- **WHEN** a device with 10 open connections opens another
- **THEN** the new connection works and the oldest one is closed

### Requirement: Client address behind a proxy
When the server is configured to trust its reverse proxy, limits by client address SHALL use the address the proxy itself reported and SHALL ignore addresses the client sent. IPv6 clients SHALL be counted by their /64 network.

#### Scenario: Faked address
- **WHEN** a client behind the proxy sends a different made-up forwarded address with each attempt
- **THEN** all its attempts count for its real address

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

### Requirement: Site and server on one address
The repository SHALL provide what is needed to build the site with Docker alone and an example configuration for Apache that serves it over HTTPS from the same address as the server, next to other sites of the same machine.

#### Scenario: Machine that already serves other sites
- **WHEN** someone follows the guide on a machine where Apache already serves other sites
- **THEN** the site and the server answer at their own domain, and the other sites are not affected

### Requirement: Stopping
When the server is asked to stop, by the terminal or by the system, it SHALL stop without waiting for connected devices and without losing any accepted command.

#### Scenario: Update during a game
- **WHEN** the container is replaced by a new version during a game
- **THEN** it stops within a couple of seconds, and devices reconnect to the same game when the new one starts
