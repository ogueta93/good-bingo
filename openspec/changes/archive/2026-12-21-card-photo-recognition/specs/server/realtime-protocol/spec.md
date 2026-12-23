## ADDED Requirements

### Requirement: Aborted game in the protocol
The host SHALL be able to send an abort game command. When accepted, the server SHALL broadcast a game aborted event with the game number to every device and then send every device a fresh view of the session, with automatic drawing turned off. The protocol version SHALL increase so outdated sites are asked to reload.

#### Scenario: Host aborts
- **WHEN** the host sends the abort game command during game 2
- **THEN** every device receives a game aborted event for game 2 followed by a view in which game 2 is in card selection

#### Scenario: Player tries to abort
- **WHEN** a player device sends the abort game command
- **THEN** the command is rejected as forbidden
