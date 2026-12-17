# Spec Delta

## MODIFIED Requirements

### Requirement: Joining as player
A device SHALL join a session as player with the game code and either a new nickname or a link code. With a nickname, the session gains a new player following the player name rules and the device receives a player token bound to that player. With a link code, the device receives a player token bound to the player the code was generated for.

#### Scenario: Player joins
- **WHEN** a device joins with a valid game code and the nickname "Diego"
- **THEN** the session gains the player "Diego" and the device receives a player token

#### Scenario: Nickname already taken
- **WHEN** a device joins with the nickname "diego" and "Diego" is in the session
- **THEN** the join is rejected with a nickname taken error

#### Scenario: Empty nickname
- **WHEN** a device joins with a nickname made only of spaces
- **THEN** the join is rejected with an invalid nickname error

#### Scenario: Paper player links a phone
- **WHEN** a device joins with the game code and the link code the host generated for Carmen
- **THEN** the device receives a player token for Carmen and sees her cards

### Requirement: Invalid codes
Joining with an unknown game code, a wrong host code or a wrong or used link code SHALL be rejected with the same invalid code error, without revealing which code was wrong.

#### Scenario: Wrong host code
- **WHEN** a device joins with a valid game code and a wrong host code
- **THEN** the join is rejected with an invalid code error

#### Scenario: Unknown game code
- **WHEN** a device joins with a game code that matches no session
- **THEN** the join is rejected with an invalid code error

#### Scenario: Used link code
- **WHEN** a device joins with a link code that was already used
- **THEN** the join is rejected with an invalid code error

## ADDED Requirements

### Requirement: Link codes
A host controller SHALL be able to generate a link code for any player still in the session, with or without devices. A link code SHALL have at least 8 characters from the game code alphabet, SHALL be shown only to host controllers, and SHALL work for a single join. Generating a new code for a player SHALL invalidate the previous one.

#### Scenario: Player lost their phone
- **WHEN** the host generates a link code for Diego and Diego joins from a new phone with it
- **THEN** the new phone is attached to Diego and the code stops working

#### Scenario: Code regenerated
- **WHEN** the host generates a second link code for Carmen
- **THEN** joining with the first code is rejected with an invalid code error

#### Scenario: Codes stay private
- **WHEN** a display or a player receives its view
- **THEN** the view contains no link code

### Requirement: Players who left lose access
When a player leaves the session, every device token of that player SHALL be revoked and its connections closed, and any pending link code for that player SHALL stop working.

#### Scenario: Player leaves from the phone
- **WHEN** Diego leaves the session from his phone
- **THEN** Diego's devices are disconnected and their tokens are rejected afterwards
