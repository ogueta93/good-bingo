## ADDED Requirements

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
