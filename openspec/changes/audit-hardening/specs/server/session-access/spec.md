## MODIFIED Requirements

### Requirement: Join attempt limit
The server SHALL reject join attempts from a client address that has made more than 10 failed join attempts in the last minute, with a rate limited error. Only attempts with a wrong game, host or link code SHALL count as failed.

#### Scenario: Guessing codes
- **WHEN** a client address fails to join 10 times within a minute and tries again
- **THEN** the attempt is rejected with a rate limited error without checking the codes

#### Scenario: Party on the same Wi-Fi
- **WHEN** ten people behind the same address try nicknames that are already taken
- **THEN** none of them is rate limited
