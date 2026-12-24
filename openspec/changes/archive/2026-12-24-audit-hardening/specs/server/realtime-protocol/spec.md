## MODIFIED Requirements

### Requirement: Probability updates
After every ball drawn and every resolved figure, the server SHALL recompute win probabilities and send them to every connected display, the only role that shows them. Probability computation SHALL NOT delay the delivery of the ball itself.

#### Scenario: New probabilities after a ball
- **WHEN** a ball is drawn
- **THEN** displays first receive the ball and then the updated probabilities

### Requirement: Host private view
A host controller's view SHALL additionally contain the host code, every card held by each player with its numbers and origin, the suggested winners for each figure with pending claims, the verdict of each waiting claim, and the pending link codes of each player.

#### Scenario: Host sees suggested winners
- **WHEN** the game is paused with pending line claims
- **THEN** host controllers see which claims are suggested as winners

### Requirement: Claim verdicts are public
A claim SHALL carry its verdict, correct or incorrect, for every role once it no longer waits. While it waits, only host controllers SHALL receive its verdict; displays and players SHALL receive the claim without it, so nobody learns it from the browser before the host resolves it. Rejecting a claim SHALL be broadcast to every device as a claim rejected event with the rejected claim. The protocol version SHALL increase so outdated sites are asked to reload.

#### Scenario: Wrong claim reaches the host
- **WHEN** Ana claims line with a row that is not fully drawn
- **THEN** host controllers receive Ana's claim as waiting with an incorrect verdict
- **AND** displays and players receive it as waiting, without a verdict

#### Scenario: Host discards the claim
- **WHEN** the host rejects Ana's claim
- **THEN** every device receives a claim rejected event and sees the claim as rejected

#### Scenario: Site built for the previous protocol
- **WHEN** a site built for protocol version 4 connects
- **THEN** it is rejected with the unsupported version error and asked to reload

## ADDED Requirements

### Requirement: Heartbeat
The server SHALL send every authenticated connection a heartbeat at least every 25 seconds. It SHALL close a connection from which nothing, not even the automatic answer to its pings, arrives for 60 seconds, or that does not accept a message for 10 seconds, and treat the device as disconnected.

#### Scenario: Phone without battery
- **WHEN** a player's phone runs out of battery without closing its connection
- **THEN** within about a minute every device sees the player as disconnected

#### Scenario: Quiet display
- **WHEN** a display stays open for an hour without anything happening in the session
- **THEN** its connection stays open
