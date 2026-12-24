## MODIFIED Requirements

### Requirement: Container deployment
The repository SHALL provide a container image definition and a compose file that build and run the server with its database stored in a persistent volume and its configuration passed through environment variables. The compose file SHALL include a web server that serves the site and the server at one address over HTTPS with an automatic certificate and SHALL NOT expose the unencrypted server to other machines. It SHALL refuse to start without the domain and the storage key.

#### Scenario: Deploying on a VPS
- **WHEN** someone clones the repository on a VPS, sets its domain and the storage key, and starts the compose file
- **THEN** the site and the server are reachable over HTTPS at that domain, and the server keeps its sessions across container restarts

#### Scenario: Unencrypted access from outside
- **WHEN** another machine connects to port 8080 of that VPS
- **THEN** it gets no answer

## ADDED Requirements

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
