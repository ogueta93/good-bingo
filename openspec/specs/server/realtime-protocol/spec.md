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
Every role SHALL see the public view: session configuration, game number and phase, auto-draw state, player nicknames with their number of cards, connection status, whether they rest and whether they have a linked device, drawn balls in order, line and bingo status, claims with their status, line/bingo progress per player, the last settlement and session statistics, including players who left marked as such.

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
A host controller's view SHALL additionally contain the host code, every card held by each player with its numbers and origin, the suggested winners for each figure with pending claims, the verdict of each waiting claim, and the pending link codes of each player.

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
After every ball drawn and every resolved figure, the server SHALL recompute win probabilities and send them to every connected display, the only role that shows them. Probability computation SHALL NOT delay the delivery of the ball itself.

#### Scenario: New probabilities after a ball
- **WHEN** a ball is drawn
- **THEN** displays first receive the ball and then the updated probabilities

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
When a device joins as a player with a link code, every connected device of the session SHALL be told that the player is now linked, and host controllers SHALL stop seeing that link code as pending.

#### Scenario: Paper player links a phone while the host watches
- **WHEN** Carmen's phone joins with the link code the host generated for her
- **THEN** every device sees Carmen as linked and the host controllers no longer list her link code

### Requirement: Winning cards are public
The public view of the current game SHALL include the winning cards: every card of a winning claim and every card a correction made a winner. Each SHALL have its number, its series if any, and its layout, and SHALL be listed once even if it won line and bingo. Other players' cards SHALL stay private until they win.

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
- **WHEN** a site built for an older protocol version connects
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
A claim SHALL carry its verdict, correct or incorrect, for every role once it no longer waits. While it waits, only host controllers SHALL receive its verdict; displays and players SHALL receive the claim without it, so nobody learns it from the browser before the host resolves it. Rejecting a claim SHALL be broadcast to every device as a claim rejected event with the rejected claim.

#### Scenario: Wrong claim reaches the host
- **WHEN** Ana claims line with a row that is not fully drawn
- **THEN** host controllers receive Ana's claim as waiting with an incorrect verdict
- **AND** displays and players receive it as waiting, without a verdict

#### Scenario: Host discards the claim
- **WHEN** the host rejects Ana's claim
- **THEN** every device receives a claim rejected event and sees the claim as rejected

### Requirement: Claim rule errors
A bingo claim while the line is open SHALL be answered with the line still open error code. Resolving a figure with an incorrect claim selected SHALL be answered with the claim not correct error code. Marking a number that has not been drawn SHALL be accepted.

#### Scenario: Early bingo
- **WHEN** a player sends a bingo claim while the line is open
- **THEN** only that player receives an error with the line still open code

#### Scenario: Awarding a wrong claim
- **WHEN** a host resolves the line selecting an incorrect claim
- **THEN** only that host receives an error with the claim not correct code and the session does not change

### Requirement: Expulsion notice
When the host removes a player, every device SHALL receive a player expelled event with the player's nickname, besides the player left event. A player leaving on their own SHALL not cause it.

#### Scenario: Removed by the host
- **WHEN** the host removes Ana
- **THEN** every device receives a player expelled event naming Ana

#### Scenario: Leaving on their own
- **WHEN** Ana leaves the session herself
- **THEN** no player expelled event is sent

### Requirement: The currency is part of the configuration
The session configuration sent to every device SHALL include its currency. Creating a session and changing the configuration SHALL accept a currency, and SHALL use euro when none is given, so older clients keep working.

#### Scenario: Configuration without currency
- **WHEN** a client changes the configuration without a currency
- **THEN** the session uses euro

### Requirement: Claims carry the caller's marks
Every claim in the public view SHALL include the numbers marked on its card when it was made.

#### Scenario: Host reviews a claim
- **WHEN** a player claims line for card 1 with five numbers marked
- **THEN** the claim the host receives lists those five numbers

### Requirement: Card styles are public
The public view SHALL include every player's card style, and a change of style SHALL be broadcast to every device. A player SHALL be able to change their own card style, and a host controller SHALL be able to change the style of any player.

#### Scenario: Player changes style
- **WHEN** Diego changes his card style to the arcade
- **THEN** every device sees Diego's card style as the arcade

#### Scenario: Player changes another player's style
- **WHEN** a player sends a card style change for another player
- **THEN** the command is rejected with a forbidden error and the style does not change

### Requirement: The player is told about the Game Master's changes
When a Game Master command renames a player, changes their resting, gives them cards (random or paper) or releases their cards, the server SHALL send that player alone a `changedByHost` event describing the change, besides the usual events. Commands sent by the player themselves SHALL not produce it.

#### Scenario: Paper card registered
- **WHEN** the Game Master registers a paper card for Carmen
- **THEN** Carmen's devices receive `changedByHost` with the added card, and no other device does

### Requirement: The Game Master releases any held card
During card selection the Game Master SHALL be able to release any held card with `releaseCard`, whoever holds it and whether it is a pool or a paper card.

#### Scenario: Release a pool card of a player
- **WHEN** the Game Master sends `releaseCard` for a card Ana reserved
- **THEN** the card leaves Ana and becomes available

### Requirement: Payments in the protocol
The host SHALL mark or unmark a payment with `setPaid`, every player summary SHALL carry `paid`, every device SHALL receive `playerPaidChanged`, and the player concerned SHALL also receive `changedByHost` with the payment change. Refusals SHALL use the codes `player_paid`, `nothing_to_pay`, `player_resting` and `no_players_paid`. The journal version SHALL be raised, so journals of the previous version are not restored.

#### Scenario: Start refused
- **WHEN** the host sends `startDrawing` with nobody paid
- **THEN** the command is rejected with `no_players_paid`

### Requirement: Rounding and extra pot in the protocol
The configuration view SHALL carry the rounding option, settable when creating the session and when changing the configuration. The game view SHALL carry the extra pot during card selection, and the settlement SHALL carry the amount carried over to the next game. A host command SHALL set the extra pot during card selection, and every change SHALL be announced to all devices with the new amount. The protocol and journal versions SHALL be raised for these fields.

#### Scenario: Extra pot announced
- **WHEN** the host sets the extra pot to 1.50 €
- **THEN** every connected device receives an extra-pot-changed event with 150 cents

### Requirement: Aborted game in the protocol
The host SHALL be able to send an abort game command. When accepted, the server SHALL broadcast a game aborted event with the game number to every device and then send every device a fresh view of the session, with automatic drawing turned off.

#### Scenario: Host aborts
- **WHEN** the host sends the abort game command during game 2
- **THEN** every device receives a game aborted event for game 2 followed by a view in which game 2 is in card selection

#### Scenario: Player tries to abort
- **WHEN** a player device sends the abort game command
- **THEN** the command is rejected as forbidden

### Requirement: Heartbeat
The server SHALL send every authenticated connection a heartbeat at least every 25 seconds. It SHALL close a connection from which nothing, not even the automatic answer to its pings, arrives for 60 seconds, or that does not accept a message for 10 seconds, and treat the device as disconnected.

#### Scenario: Phone without battery
- **WHEN** a player's phone runs out of battery without closing its connection
- **THEN** within about a minute every device sees the player as disconnected

#### Scenario: Quiet display
- **WHEN** a display stays open for an hour without anything happening in the session
- **THEN** its connection stays open

### Requirement: Players' game box in the protocol
The public view SHALL say whether the players' game box is visible, and it SHALL be visible when a session is created. A host command SHALL change it in any phase until the session is closed, and every change SHALL be announced to all devices. The choice SHALL stay from game to game, after aborting a game and after a server restart. Sessions stored before this command existed SHALL be restored with the box visible.

#### Scenario: Change announced
- **WHEN** a host sends `setPlayerStage` with `visible` false while a game is drawing
- **THEN** every connected device receives `playerStageChanged` with `visible` false

#### Scenario: Joining later
- **WHEN** a player joins after the host turned the box off
- **THEN** their first view says the box is not visible

#### Scenario: Player tries to change it
- **WHEN** a player sends `setPlayerStage`
- **THEN** the command is rejected with a forbidden error and nothing changes

#### Scenario: Closed session
- **WHEN** a host sends `setPlayerStage` after closing the session
- **THEN** the command is rejected with a session closed error

#### Scenario: Server restart
- **WHEN** the server restarts after the host turned the box off
- **THEN** the restored session still has it turned off
