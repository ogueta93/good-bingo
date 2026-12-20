# bingo/players Specification

## Purpose

Defines the lifecycle of the players of a session: players added by the host without a device, unique names, renaming, sitting a game out and leaving the session.

## Requirements

### Requirement: Players added by the host
The host SHALL be able to add a player to the session by name at any time until the session is closed. A player added by the host has no device and the host acts on their behalf.

#### Scenario: Paper player without phone
- **WHEN** the host adds the player "Carmen"
- **THEN** the session gains the player "Carmen" with no device

#### Scenario: Session closed
- **WHEN** the host adds a player after the session is closed
- **THEN** the request is rejected with a session closed error

### Requirement: Player names
A player name SHALL have between 1 and 14 characters after trimming spaces, so it fits the standings, the announcements and the tags over winning cards on the display. Names SHALL be unique among the players still in the session regardless of letter case, whether the player joined from a device or was added by the host.

#### Scenario: Name taken by a device player
- **WHEN** the host adds "diego" while the player "Diego" is in the session
- **THEN** the request is rejected with a name taken error

#### Scenario: Name of a player who left
- **WHEN** the host adds "Diego" after the previous "Diego" left the session
- **THEN** a new player "Diego" is added

#### Scenario: Name made of spaces
- **WHEN** the host adds a player named "   "
- **THEN** the request is rejected with an invalid name error

#### Scenario: Name too long
- **WHEN** a player joins with the 15-character name "Maximiliano Gil"
- **THEN** the request is rejected with an invalid name error

### Requirement: Renaming a player
A player SHALL be renamed while the session is open and no game is drawing or paused, following the player name rules. Statistics and records SHALL show the current name.

#### Scenario: Player changes nickname
- **WHEN** "Diego" is renamed to "Diego G." between games
- **THEN** every view and ranking shows "Diego G." for that player

#### Scenario: Rename to a taken name
- **WHEN** "Diego" is renamed to "alejandro" while "Alejandro" is in the session
- **THEN** the request is rejected with a name taken error

#### Scenario: Rename during a game
- **WHEN** "Diego" is renamed while a game is drawing or paused
- **THEN** the request is rejected with an invalid session state error and the name stays

### Requirement: Resting
While card selection is open, a player SHALL be able to rest for the upcoming game and to stop resting. A resting player keeps their cards reserved but does not take part in games that start while they rest.

#### Scenario: Player sits a game out
- **WHEN** Diego holds 3 cards, rests, and the game starts drawing
- **THEN** Diego's cards are not part of the game and Diego still holds them

#### Scenario: Player comes back
- **WHEN** a resting player stops resting before the next game starts drawing
- **THEN** their cards take part in that game

#### Scenario: Resting during a game
- **WHEN** a player tries to start or stop resting while a game is drawing
- **THEN** the request is rejected with an invalid session state error

### Requirement: Releasing a resting player's cards
While card selection is open, the host SHALL be able to release every card held by a resting player. Each card is released with the usual release rules.

#### Scenario: Player rests too long
- **WHEN** the host releases the cards of a resting player who holds 4 pool cards
- **THEN** the 4 cards become available and the player keeps resting with no cards

#### Scenario: Player not resting
- **WHEN** the host tries to release the cards of a player who is not resting
- **THEN** the request is rejected with a player not resting error

### Requirement: Leaving the session
While no game is drawing or paused, a player SHALL be able to leave the session. Their cards are released with the usual release rules. A player who left keeps their statistics but can no longer act or be acted on.

#### Scenario: Player goes home
- **WHEN** Diego leaves between games while holding 2 cards
- **THEN** his cards are released and Diego no longer appears among the players of the session

#### Scenario: Statistics of a player who left
- **WHEN** a player who won a bingo leaves the session
- **THEN** the session statistics still include that player and their bingo, marked as left

#### Scenario: Leaving during a game
- **WHEN** a player tries to leave while a game is drawing
- **THEN** the request is rejected with an invalid session state error

#### Scenario: Acting on a player who left
- **WHEN** the host registers a card for a player who left
- **THEN** the request is rejected with an unknown player error

### Requirement: Card style
Every player SHALL have a card style, one of: neon sign, marquee, slot machine, arcade, deck of cards, VIP ticket, synthwave sunset, lucky table, VIP jewel, roulette, jukebox and cabaret. A new player SHALL start with the neon sign style. The style SHALL only be changeable while no game is drawing or paused, and SHALL NOT affect the game in any way.

#### Scenario: New player
- **WHEN** Diego joins the session
- **THEN** Diego's card style is the neon sign

#### Scenario: Changing between games
- **WHEN** Diego changes his card style to the slot machine during card selection
- **THEN** Diego's card style is the slot machine and his cards are unchanged

#### Scenario: Changing during a game
- **WHEN** Diego changes his card style while a game is drawing or paused
- **THEN** the request is rejected with an invalid session state error

#### Scenario: Session closed
- **WHEN** a player changes their card style after the session is closed
- **THEN** the request is rejected with a session closed error

### Requirement: Paying for a game
While card selection is open, the host SHALL be able to mark a player as paid for the current game and undo it. A player is marked as paid for all the cards they hold; a player with no cards or resting cannot be marked. While a player is marked as paid, neither the player nor the host SHALL be able to change that player's cards or set them resting. Drawing SHALL not start until at least one player has paid, and only paid players' cards SHALL play: an unpaid player keeps their cards, like a resting player, and does not take part. Opening the next game SHALL clear every payment.

#### Scenario: No payment, no start
- **WHEN** the host starts the drawing and nobody is marked as paid
- **THEN** the drawing does not start

#### Scenario: Paid player cannot change cards
- **WHEN** Ana is marked as paid and tries to take another card
- **THEN** the card is refused until the host undoes her payment

#### Scenario: Unpaid player keeps the cards
- **WHEN** drawing starts with Ana paid and Bea unpaid
- **THEN** only Ana's cards play, and Bea keeps hers for the next game

#### Scenario: Next game
- **WHEN** the host opens game 2
- **THEN** no player is marked as paid
