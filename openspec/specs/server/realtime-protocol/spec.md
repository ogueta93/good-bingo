# server/realtime-protocol Specification

## Purpose

Defines the real-time conversation between devices and the server: how a connection is authenticated, what each role can see and do, how commands are answered and how every connected device stays up to date.

## Requirements

### Requirement: Connection authentication
A device SHALL open a WebSocket connection and send its device token as the first message. Any other first message, an invalid token, or no message within 10 seconds SHALL close the connection with an error.

#### Scenario: Authenticated connection
- **WHEN** a device connects and sends a valid device token first
- **THEN** the connection is accepted for that device's role

#### Scenario: Command before authentication
- **WHEN** a device sends a game command as its first message
- **THEN** the server replies with an unauthenticated error and closes the connection

### Requirement: Protocol version
Every connection SHALL declare the protocol version it speaks. A version the server does not support SHALL be rejected with an unsupported version error before any other exchange.

#### Scenario: Outdated client
- **WHEN** a device authenticates declaring an unsupported protocol version
- **THEN** the server replies with an unsupported version error and closes the connection

### Requirement: Initial view
Right after authentication, the server SHALL send the device the complete current view of the session for its role.

#### Scenario: Display connects mid-game
- **WHEN** a display authenticates while the 23rd ball has been drawn
- **THEN** it receives a view with the 23 drawn balls in order, the players and the current claims

### Requirement: Public view
Every role SHALL see the public view: session configuration, game number and phase, auto-draw state, player nicknames with their number of cards, connection status, whether they rest and whether they have a linked device, drawn balls in order, line and bingo status, claims with their status, win probabilities and line/bingo progress per player, the last settlement and session statistics, including players who left marked as such.

#### Scenario: Player sees the drum view
- **WHEN** a player switches to the drum view
- **THEN** the data needed is already part of the player's view without extra permissions

#### Scenario: Resting player is visible
- **WHEN** Diego rests for the upcoming game
- **THEN** every device sees Diego marked as resting

### Requirement: Available cards view
While card selection is open, the public view SHALL include the available pool cards with their numbers so players can choose them.

#### Scenario: Choosing a card
- **WHEN** card selection is open
- **THEN** every player sees the identifier and numbers of each available card

### Requirement: Player private view
A player's view SHALL additionally contain that player's cards with their numbers, origin and marks. It SHALL NOT contain other players' cards numbers or marks.

#### Scenario: Own cards only
- **WHEN** Diego and Alejandro both hold cards
- **THEN** Diego's view includes his cards and marks and not Alejandro's

### Requirement: Host private view
A host controller's view SHALL additionally contain the host code, every card held by each player with its numbers and origin, the suggested winners for each figure with pending claims, and the pending link codes of each player.

#### Scenario: Host sees suggested winners
- **WHEN** the game is paused with pending line claims
- **THEN** host controllers see which claims are suggested as winners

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

### Requirement: Command replies
Every command SHALL carry a client-chosen request identifier. The server SHALL answer the sender with either an acceptance or an error carrying a stable error code that names the domain or access rule that rejected it. Rejected commands SHALL NOT change the session.

#### Scenario: Rejected reservation
- **WHEN** a player reserves a card already held by another player
- **THEN** only that player receives an error with the card unavailable code and the same request identifier

#### Scenario: Malformed message
- **WHEN** a device sends a message that is not a valid command
- **THEN** it receives a malformed message error and the connection stays open

### Requirement: State broadcasting
After every accepted command, every connected device of the session SHALL receive the resulting changes, filtered according to its role, in the order the commands were accepted.

#### Scenario: Ball drawn
- **WHEN** a host draws a ball
- **THEN** every display, host controller and player of the session receives the new ball

#### Scenario: Private change stays private
- **WHEN** Diego marks a number on his card
- **THEN** Diego's devices and host controllers receive the mark and Alejandro's devices do not

### Requirement: Probability updates
After every ball drawn and every resolved figure, the server SHALL recompute win probabilities and send them to every connected device. Probability computation SHALL NOT delay the delivery of the ball itself.

#### Scenario: New probabilities after a ball
- **WHEN** a ball is drawn
- **THEN** devices first receive the ball and then the updated probabilities

### Requirement: Several devices per player
A player MAY be connected from several devices with the same token, and all of them SHALL receive the same updates.

#### Scenario: Phone and tablet
- **WHEN** a player is connected from a phone and a tablet and marks a number on the phone
- **THEN** the tablet also receives the mark

### Requirement: Connection status
When the last connection of a player closes, the player SHALL be shown as disconnected to every device; when it reconnects, as connected.

#### Scenario: Player loses connection
- **WHEN** Diego's only connection drops
- **THEN** the other devices see Diego as disconnected while his cards stay reserved

### Requirement: Protocol types for the frontend
The protocol message definitions SHALL be generated as TypeScript types from the Rust definitions, and the generated files SHALL match the server's current protocol.

#### Scenario: Protocol changes
- **WHEN** a protocol message is changed in Rust and the types are regenerated
- **THEN** the TypeScript files reflect the change without manual edits

### Requirement: Player commands
A player SHALL be able to reserve, quick pick and release cards, mark and unmark numbers, claim, rename themselves, start or stop resting and leave the session, always on their own player and with the same rules that apply when the host does it for them.

#### Scenario: Player rests from the phone
- **WHEN** Diego's device sets Diego to rest during card selection
- **THEN** Diego is resting for the upcoming game

#### Scenario: Player renames another player
- **WHEN** Diego's device tries to rename Alejandro
- **THEN** the command is rejected with a forbidden error

### Requirement: Player linking is broadcast
When a device joins as a player with a link code, every connected device of the session SHALL be told that the player is now linked, and host controllers SHALL stop seeing that link code as pending. The protocol version SHALL increase so outdated sites are asked to reload.

#### Scenario: Paper player links a phone while the host watches
- **WHEN** Carmen's phone joins with the link code the host generated for her
- **THEN** every device sees Carmen as linked and the host controllers no longer list her link code

#### Scenario: Site built for the previous protocol
- **WHEN** a site built for the previous protocol version connects
- **THEN** it is rejected with the unsupported version error and asked to reload

### Requirement: Winning cards are public
The public view of the current game SHALL include the winning cards: every card of a winning claim and every card a correction made a winner. Each SHALL have its number, its series if any, and its layout, and SHALL be listed once even if it won line and bingo. Other players' cards SHALL stay private until they win. The protocol version SHALL increase so outdated sites are asked to reload.

#### Scenario: Line winner in the view
- **WHEN** a display connects after the line was won by card 12
- **THEN** its view includes card 12 with its layout among the winning cards

#### Scenario: Card held on paper wins
- **WHEN** the host claims bingo for a paper card and resolves it as the winner
- **THEN** that card and its layout are among the winning cards

#### Scenario: Losing cards stay private
- **WHEN** a display receives the view during the drawing
- **THEN** it has the layouts of the winning cards only, never of other players' cards

#### Scenario: Outdated site
- **WHEN** a site built for the previous protocol version connects
- **THEN** it is rejected as unsupported and asked to reload

### Requirement: Winning cards follow resolutions
When a figure is resolved and when the host corrects the winners, every device SHALL receive the updated winning cards with that event. Opening the next game SHALL empty them.

#### Scenario: Line resolved
- **WHEN** the host resolves the line with card 12 as the winner
- **THEN** the figure-resolved event that every device receives includes card 12 with its layout among the winning cards

#### Scenario: Correction
- **WHEN** the host corrects the bingo winners from card 12 to card 30 after the game finished
- **THEN** every device receives winning cards that include card 30 and the line winners, and no longer include card 12 unless it won the line

#### Scenario: Next game
- **WHEN** the host opens the next game
- **THEN** the winning cards of the public view are empty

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
