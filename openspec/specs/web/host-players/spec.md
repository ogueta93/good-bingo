# web/host-players Specification

## Purpose

Defines how the host manages the players of a session and their cards from the host controller: players without a device, names, resting, removal, link codes shown as QR, and paper cards registered by typing their numbers, including forgotten cards added to the current game.

## Requirements

### Requirement: Player list
The host controller SHALL list the players still in the session with their name, number of cards, the amount they owe for the upcoming or current game at the configured price, whether they are connected, resting, and whether they have a linked device. Opening a player SHALL show their cards, telling paper cards apart from digital ones.

#### Scenario: Paying for cards
- **WHEN** Diego holds 3 cards and the price is 1.50 €
- **THEN** the list shows Diego with 3 cards and 4.50 €

#### Scenario: Resting player
- **WHEN** Alejandro rests for the upcoming game
- **THEN** the list shows him as resting and he owes nothing for that game

### Requirement: Adding players
The host SHALL be able to add a player by name at any time while the session is open. Names SHALL be trimmed and have between 1 and 20 characters. A name already in use SHALL be rejected with the translated message.

#### Scenario: Paper player
- **WHEN** the host adds "Carmen"
- **THEN** Carmen appears in the list without a device

#### Scenario: Name taken
- **WHEN** the host adds "diego" while Diego is in the session
- **THEN** the host controller shows that the name is already in use

### Requirement: Renaming, resting and removing
The host SHALL be able to rename any player while the session is open, and to set or clear resting for any player while card selection is open. While no game is drawing or paused, the host SHALL be able to remove a player after confirming it. The confirmation SHALL say that the player's cards are released and their devices lose access, while their statistics are kept.

#### Scenario: Rename
- **WHEN** the host renames Alejandro to "Ale"
- **THEN** every device shows "Ale"

#### Scenario: Remove after confirming
- **WHEN** the host confirms removing Alejandro between games
- **THEN** Alejandro disappears from the list and his cards become available again

#### Scenario: Resting not offered during a game
- **WHEN** a game is drawing
- **THEN** the host controller does not offer changing resting or removing players

### Requirement: Releasing a resting player's cards
While card selection is open, the host SHALL be able to release every card of a resting player after confirming it.

#### Scenario: Player rests too long
- **WHEN** the host releases the cards of Alejandro, who is resting
- **THEN** Alejandro holds no cards and his pool cards become available to other players

### Requirement: Link codes
The host SHALL be able to generate a link code for any player still in the session. The host controller SHALL show the code as text and as a QR code that opens the site and joins as that player. A pending link code SHALL stay visible until it is used or replaced, and generating a new one SHALL replace it. Link codes SHALL be shown only on host controllers.

#### Scenario: Carmen gets a phone
- **WHEN** the host shows Carmen's link code and Carmen scans the QR with her phone
- **THEN** her phone opens the player screen as Carmen and the code disappears from the host controller

#### Scenario: Code replaced
- **WHEN** the host generates a new link code for Carmen
- **THEN** the previous code stops working and the new one is shown

### Requirement: Registering a paper card
While card selection is open, the host SHALL be able to register a paper card for a player by typing its 15 numbers, five per row, in any order within the row. The host controller SHALL place each number in its column and show a preview of the card. A card that someone else holds SHALL be rejected with the translated message.

#### Scenario: Card typed row by row
- **WHEN** the host types 3 25 41 60 88, 7 12 33 54 72 and 19 28 47 66 90 for Carmen
- **THEN** the card preview shows each number in its column and the card is registered for Carmen

### Requirement: Paper card checks
Before sending a paper card, the host controller SHALL check it against the card rules and point out each problem where it is: a number out of range or repeated, a row without exactly five numbers, two numbers of a row in the same column, an empty column, and a column whose numbers do not go up from top to bottom. A card with problems SHALL NOT be sent.

#### Scenario: Typing mistake
- **WHEN** the host types 95 in a row
- **THEN** the number is marked as out of range and nothing is sent

#### Scenario: Column out of order
- **WHEN** the host types 19 in the second row and 12 in the third row
- **THEN** the second column is marked as not going up and nothing is sent

#### Scenario: Card held by another player
- **WHEN** the numbers match a card that Diego holds
- **THEN** the host controller shows the translated message and asks for another card

### Requirement: Forgotten paper cards
While the game is paused, and after it finishes until the next game opens, the host SHALL be able to register a paper card for any player still in the session into the current game, with the same entry and checks. The host controller SHALL say that the card's price is added to the prize pool and SHALL show the updated pool.

#### Scenario: Card forgotten before the start
- **WHEN** the game is paused and the host registers a forgotten paper card for Carmen
- **THEN** the card joins the current game and the prize pool grows by the card price

#### Scenario: Not while drawing
- **WHEN** the game is drawing
- **THEN** registering a paper card is not offered until the host pauses

### Requirement: Releasing a paper card
While card selection is open, the host SHALL be able to release a player's paper card after confirming it.

#### Scenario: Wrong card registered
- **WHEN** the host releases a paper card registered by mistake for Carmen
- **THEN** the card no longer appears among Carmen's cards
