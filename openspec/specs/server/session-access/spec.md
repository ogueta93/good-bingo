# server/session-access Specification

## Purpose

Defines how a host creates a bingo session on the server and how displays, host controllers and players get access to it with codes and private device tokens, including reconnection and revoking host access.

## Requirements

### Requirement: Session creation
The server SHALL let anyone create a session by providing the card price, line and bingo percentages and number of series. The response SHALL contain the public game code, the private host code and a host device token for the creating device.

#### Scenario: Creating a session
- **WHEN** a device creates a session with price 1.00 €, line 20%, bingo 70% and 20 series
- **THEN** the server returns a game code, a host code and a host device token
- **AND** the session is ready for card selection

#### Scenario: Invalid configuration
- **WHEN** a device creates a session with line 40% and bingo 70%
- **THEN** the server rejects the request with the invalid distribution error and creates nothing

### Requirement: Game code
Each session SHALL have a public game code of 6 characters drawn from uppercase letters and digits excluding ambiguous characters (0, O, 1, I, L). Game codes SHALL be unique among stored sessions and SHALL be accepted regardless of letter case.

#### Scenario: Code format
- **WHEN** a session is created
- **THEN** its game code has 6 characters and none of them is 0, O, 1, I or L

#### Scenario: Lowercase entry
- **WHEN** a player enters the game code in lowercase
- **THEN** the code is accepted

### Requirement: Host code
Each session SHALL have a private host code of at least 10 characters from the same alphabet as the game code. The host code SHALL only be sent to host controller devices and SHALL never appear in display or player views.

#### Scenario: Host code hidden from displays
- **WHEN** a display or a player receives the session view
- **THEN** the view does not contain the host code

### Requirement: Joining as display
A device SHALL join a session as display with the game code alone. A display receives a device token and a read-only view of the session.

#### Scenario: Display joins
- **WHEN** a device joins with a valid game code as display
- **THEN** it receives a display device token

#### Scenario: Display tries to control the game
- **WHEN** a display sends any game command
- **THEN** the command is rejected with a forbidden error and the session does not change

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

### Requirement: Joining as host controller
A device SHALL join a session as host controller with the game code and the host code. Several host controller devices MAY be connected to the same session at the same time.

#### Scenario: Second host device
- **WHEN** a phone joins with the game code and the correct host code while the creating device is connected
- **THEN** the phone receives a host device token and both devices can control the session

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

### Requirement: Join attempt limit
The server SHALL reject join attempts from a client address that has made more than 10 failed join attempts in the last minute, with a rate limited error. Only attempts with a wrong game, host or link code SHALL count as failed.

#### Scenario: Guessing codes
- **WHEN** a client address fails to join 10 times within a minute and tries again
- **THEN** the attempt is rejected with a rate limited error without checking the codes

#### Scenario: Party on the same Wi-Fi
- **WHEN** ten people behind the same address try nicknames that are already taken
- **THEN** none of them is rate limited

### Requirement: Reconnection
A device SHALL be able to reconnect at any time with its device token and recover the same role and, for players, the same player with their cards and marks. Disconnecting SHALL NOT remove a player from the session.

#### Scenario: Player reloads the page
- **WHEN** a player's phone reconnects with its player token after a reload
- **THEN** it is attached to the same player and receives that player's cards and marks

#### Scenario: Invalid token
- **WHEN** a device connects with a token that does not belong to any stored session
- **THEN** the connection is rejected with an invalid token error

### Requirement: Host code regeneration
A host controller SHALL be able to regenerate the host code. The old host code SHALL stop working and every other host controller token SHALL be revoked and its connections closed. The requesting device keeps its access.

#### Scenario: Leaked host code
- **WHEN** a host controller regenerates the host code
- **THEN** it receives the new host code
- **AND** joining with the old host code is rejected with an invalid code error
- **AND** other host controller devices are disconnected and their tokens rejected

### Requirement: Tokens are private and unguessable
Device tokens SHALL contain at least 128 bits of randomness and SHALL only be sent to the device they belong to.

#### Scenario: Token never broadcast
- **WHEN** any device receives a session view or update
- **THEN** it contains no device token other than its own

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
