# Spec Delta

## MODIFIED Requirements

### Requirement: Public view
Every role SHALL see the public view: session configuration, game number and phase, auto-draw state, player nicknames with their number of cards, connection status, whether they rest and whether they have a linked device, drawn balls in order, line and bingo status, claims with their status, win probabilities and line/bingo progress per player, the last settlement and session statistics, including players who left marked as such.

#### Scenario: Player sees the drum view
- **WHEN** a player switches to the drum view
- **THEN** the data needed is already part of the player's view without extra permissions

#### Scenario: Resting player is visible
- **WHEN** Diego rests for the upcoming game
- **THEN** every device sees Diego marked as resting

### Requirement: Host private view
A host controller's view SHALL additionally contain the host code, every card held by each player with its numbers and origin, the suggested winners for each figure with pending claims, and the pending link codes of each player.

#### Scenario: Host sees suggested winners
- **WHEN** the game is paused with pending line claims
- **THEN** host controllers see which claims are suggested as winners

### Requirement: Commands by role
The server SHALL accept host commands only from host controllers: session setup, player management (add, rename, rest, remove, link codes, physical cards and releasing a resting player's cards), drawing control, claims for any card, figure resolution, finished game correction, next game, closing and host code regeneration. Player commands SHALL only be accepted from players acting on their own player. Displays SHALL send no commands.

#### Scenario: Player tries a host command
- **WHEN** a player sends a draw command
- **THEN** the command is rejected with a forbidden error and the session does not change

#### Scenario: Host registers a physical card for a player
- **WHEN** a host controller registers a physical card for Diego
- **THEN** the card is added to Diego's cards

#### Scenario: Host acts for a paper player
- **WHEN** a host controller sets Carmen, who has no device, to rest
- **THEN** Carmen is resting for the upcoming game

## ADDED Requirements

### Requirement: Player commands
A player SHALL be able to reserve, quick pick and release cards, mark and unmark numbers, claim, rename themselves, start or stop resting and leave the session, always on their own player and with the same rules that apply when the host does it for them.

#### Scenario: Player rests from the phone
- **WHEN** Diego's device sets Diego to rest during card selection
- **THEN** Diego is resting for the upcoming game

#### Scenario: Player renames another player
- **WHEN** Diego's device tries to rename Alejandro
- **THEN** the command is rejected with a forbidden error
