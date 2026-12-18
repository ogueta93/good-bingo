# Spec Delta

## ADDED Requirements

### Requirement: Claim verdicts are public
Every claim in the public view and in the claim submitted event SHALL carry its verdict, correct or incorrect, so every role can show it. Rejecting a claim SHALL be broadcast to every device as a claim rejected event with the rejected claim. The protocol version SHALL increase so outdated sites are asked to reload.

#### Scenario: Wrong claim reaches the host
- **WHEN** Ana claims line with a row that is not fully drawn
- **THEN** every device receives Ana's claim as waiting with an incorrect verdict

#### Scenario: Host discards the claim
- **WHEN** the host rejects Ana's claim
- **THEN** every device receives a claim rejected event and sees the claim as rejected

#### Scenario: Site built for the previous protocol
- **WHEN** a site built for protocol version 4 connects
- **THEN** it is rejected with the unsupported version error and asked to reload

### Requirement: Claim rule errors
A bingo claim while the line is open SHALL be answered with the line still open error code. Resolving a figure with an incorrect claim selected SHALL be answered with the claim not correct error code. Marking a number that has not been drawn SHALL be accepted.

#### Scenario: Early bingo
- **WHEN** a player sends a bingo claim while the line is open
- **THEN** only that player receives an error with the line still open code

#### Scenario: Awarding a wrong claim
- **WHEN** a host resolves the line selecting an incorrect claim
- **THEN** only that host receives an error with the claim not correct code and the session does not change

## MODIFIED Requirements

### Requirement: Commands by role
The server SHALL accept host commands only from host controllers:
- session setup;
- player management: add, rename, rest, remove, link codes, physical cards and releasing a resting player's cards;
- drawing control;
- claims for any card, and rejecting claims;
- figure resolution;
- finished game correction;
- next game, closing and host code regeneration.

Player commands SHALL only be accepted from players acting on their own player. Displays SHALL send no commands.

#### Scenario: Player tries a host command
- **WHEN** a player sends a draw command
- **THEN** the command is rejected with a forbidden error and the session does not change

#### Scenario: Host registers a physical card for a player
- **WHEN** a host controller registers a physical card for Diego
- **THEN** the card is added to Diego's cards

#### Scenario: Host acts for a paper player
- **WHEN** a host controller sets Carmen, who has no device, to rest
- **THEN** Carmen is resting for the upcoming game

#### Scenario: Player tries to reject a claim
- **WHEN** a player sends a reject claim command
- **THEN** the command is rejected with a forbidden error and the claim keeps waiting
