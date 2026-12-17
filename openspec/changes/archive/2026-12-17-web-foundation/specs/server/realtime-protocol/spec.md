## ADDED Requirements

### Requirement: Player linking is broadcast
When a device joins as a player with a link code, every connected device of the session SHALL be told that the player is now linked, and host controllers SHALL stop seeing that link code as pending. The protocol version SHALL increase so outdated sites are asked to reload.

#### Scenario: Paper player links a phone while the host watches
- **WHEN** Carmen's phone joins with the link code the host generated for her
- **THEN** every device sees Carmen as linked and the host controllers no longer list her link code

#### Scenario: Site built for the previous protocol
- **WHEN** a site built for the previous protocol version connects
- **THEN** it is rejected with the unsupported version error and asked to reload
