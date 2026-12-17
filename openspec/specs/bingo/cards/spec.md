# bingo/cards Specification

## Purpose

Defines what a valid Spanish 90-ball bingo card is, how a game session generates its card pool from series of 6 cards, and how players reserve, keep and release virtual cards or have physical cards registered for them across the games of a session.

## Requirements

### Requirement: Card structure
A card SHALL be a grid of 3 rows by 9 columns containing exactly 15 distinct numbers between 1 and 90, with exactly 5 numbers per row. Column 1 holds numbers 1–9, columns 2 to 8 hold their decade (10–19 … 70–79) and column 9 holds 80–90. Every column SHALL contain between 1 and 3 numbers, in ascending order from top to bottom.

#### Scenario: Valid card is accepted
- **WHEN** a card is built with 15 distinct numbers, 5 per row, each in its column range, every column non-empty and sorted top to bottom
- **THEN** the card is created successfully

#### Scenario: Row with wrong number count is rejected
- **WHEN** a card is built with a row containing 4 or 6 numbers
- **THEN** the card is rejected with an invalid row error

#### Scenario: Number outside its column range is rejected
- **WHEN** a card is built with the number 25 placed in column 2
- **THEN** the card is rejected with a column range error

#### Scenario: Number 90 belongs to the last column
- **WHEN** a card is built with the number 90 in column 9
- **THEN** the card is accepted

#### Scenario: Empty column is rejected
- **WHEN** a card is built with no numbers in one of its columns
- **THEN** the card is rejected with an empty column error

#### Scenario: Unsorted column is rejected
- **WHEN** a card is built with a column whose numbers are not ascending from top to bottom
- **THEN** the card is rejected with an unsorted column error

### Requirement: Series generation
The system SHALL generate series of 6 valid cards that together contain every number from 1 to 90 exactly once.

#### Scenario: Series covers all numbers once
- **WHEN** a series is generated
- **THEN** it contains 6 valid cards
- **AND** the union of their numbers is exactly 1 to 90 with no repetition

### Requirement: Session card pool
When a game session is created, the system SHALL generate the session's card pool from the number of series configured by the host. The pool is shared by all games of the session. Every card SHALL have a unique card identifier within the session, and no two cards in the session SHALL contain the same 15 numbers.

#### Scenario: Pool size matches configuration
- **WHEN** a session is created with 20 series
- **THEN** the pool contains 120 cards grouped in 20 series

#### Scenario: Host adds series
- **WHEN** the host adds 5 series while card selection is open
- **THEN** 30 new available cards are added to the pool without changing existing cards

### Requirement: Card selection window
Players SHALL be able to reserve, keep or release cards only while card selection is open, which is the sales phase before each game of the session.

#### Scenario: Reservation during a game
- **WHEN** a player tries to reserve or release a card while a game is drawing
- **THEN** the operation is rejected with a selection closed error

### Requirement: Card reservation
A player SHALL be able to reserve specific available pool cards, or request a quick pick of N random available cards. A reserved card SHALL belong to exactly one player and stop being available to others.

#### Scenario: Player reserves an available card
- **WHEN** a player reserves an available pool card
- **THEN** the card is assigned to that player and is no longer available

#### Scenario: Card already reserved by another player
- **WHEN** a player tries to reserve a card reserved by another player
- **THEN** the reservation is rejected with a card unavailable error

#### Scenario: Quick pick
- **WHEN** a player requests a quick pick of 3 cards and at least 3 cards are available
- **THEN** 3 available cards are reserved for that player

#### Scenario: Not enough available cards
- **WHEN** a player requests more cards than are available
- **THEN** the request is rejected and no card is reserved

### Requirement: Reservations persist between games
Cards held by a player SHALL remain reserved for that player in the next game of the same session unless the player releases them.

#### Scenario: Kept cards in the next game
- **WHEN** a game finishes and the next game's card selection opens
- **THEN** every player still holds the same virtual and physical cards as in the previous game
- **AND** those cards are not available to other players

### Requirement: Releasing a pool card
A player SHALL be able to release a pool card they hold, making it available to any player again.

#### Scenario: Released pool card can be taken by another player
- **WHEN** a player releases a pool card and another player reserves it
- **THEN** the card is assigned to the second player

### Requirement: Cards per player limit
Each player SHALL hold between 1 and 24 cards to take part in a game, counting both reserved pool cards and registered physical cards.

#### Scenario: Exceeding the limit
- **WHEN** a player holding 24 cards tries to reserve or register another card
- **THEN** the operation is rejected with a card limit error

#### Scenario: Player without cards
- **WHEN** a game starts drawing
- **THEN** players holding no cards do not take part in that game

### Requirement: Physical card registration
While card selection is open, the host SHALL be able to register a physical card for a player by providing its numbers. The card SHALL be validated with the card structure rules and marked as physical.

#### Scenario: Valid physical card is registered
- **WHEN** the host registers a valid physical card for a player
- **THEN** the card is assigned to that player with physical origin

#### Scenario: Invalid physical card
- **WHEN** the host registers a physical card that breaks the card structure rules
- **THEN** the registration is rejected with the corresponding validation error

### Requirement: Physical card uniqueness
A physical card SHALL NOT be registered if a card with the same numbers is already held by any player. If it matches an available pool card, that pool card SHALL be withdrawn from the pool for the rest of the session.

#### Scenario: Card already held by another player
- **WHEN** the host registers a physical card whose numbers match a card held by another player
- **THEN** the registration is rejected with a duplicate card error

#### Scenario: Card matches an available pool card
- **WHEN** the host registers a physical card whose numbers match an available pool card
- **THEN** the physical card is registered
- **AND** the matching pool card is no longer available to any player

### Requirement: Physical cards are not offered to other players
Physical cards SHALL never appear among the cards available for reservation.

#### Scenario: Pool listing excludes physical cards
- **WHEN** a player lists the available cards
- **THEN** no physical card is included

### Requirement: Releasing a physical card
A player SHALL be able to release a physical card they hold. A released physical card SHALL become inactive: it is not available to anyone and can only be used again if the host registers it again.

#### Scenario: Released physical card is not available
- **WHEN** a player releases a physical card
- **THEN** the card is no longer held by the player and does not appear among available cards

#### Scenario: Re-registering a released physical card
- **WHEN** the host registers again the numbers of an inactive physical card for a player
- **THEN** the same card identity is reactivated and assigned to that player

### Requirement: Card history survives release
Releasing a card SHALL NOT delete it from the session. The card keeps its identity and its game history for the whole session.

#### Scenario: Released card keeps its history
- **WHEN** a card that won a line in an earlier game is released
- **THEN** the session still records that card's line win
