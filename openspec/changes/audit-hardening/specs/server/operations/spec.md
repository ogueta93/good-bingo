## MODIFIED Requirements

### Requirement: Configuration from the environment
The server SHALL read its configuration from environment variables with documented defaults: listen address, database file path, allowed frontend origins, inactivity time, closed session retention, maximum active sessions, maximum devices per session and maximum sessions created per client address and hour. An invalid value SHALL stop the server at startup with a message naming the variable.

#### Scenario: Defaults
- **WHEN** the server starts with no configuration variables
- **THEN** it listens on port 8080 with its default values

#### Scenario: Invalid value
- **WHEN** the maximum active sessions variable is set to "many"
- **THEN** the server does not start and reports the invalid variable

### Requirement: Resource limits
The server SHALL reject session creation when the maximum number of active sessions is reached, reject new device joins when a session reaches its maximum number of devices, reject session creation from a client address that already created the configured number of sessions in the last hour (20 by default), and close connections that send messages larger than 64 KB.

#### Scenario: Server full
- **WHEN** the maximum number of active sessions is reached and a device creates a session
- **THEN** the request is rejected with a server full error

#### Scenario: Oversized message
- **WHEN** a device sends a message larger than 64 KB
- **THEN** the server closes that connection

#### Scenario: One address filling the server
- **WHEN** an address that created 20 sessions in the last hour creates another
- **THEN** the request is rejected with a rate limited error and other addresses can still create sessions

## ADDED Requirements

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
