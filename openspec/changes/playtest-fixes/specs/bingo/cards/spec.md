## MODIFIED Requirements

### Requirement: Card reservation
A player SHALL be able to reserve specific available pool cards, or request a quick pick of N random available cards. The host SHALL be able to request the same quick pick on behalf of any player, so a player without a phone can be given random cards. A reserved card SHALL belong to exactly one player and stop being available to others.

#### Scenario: Player reserves an available card
- **WHEN** a player reserves an available pool card
- **THEN** the card is assigned to that player and is no longer available

#### Scenario: Card already reserved by another player
- **WHEN** a player tries to reserve a card reserved by another player
- **THEN** the reservation is rejected with a card unavailable error

#### Scenario: Quick pick
- **WHEN** a player requests a quick pick of 3 cards and at least 3 cards are available
- **THEN** 3 available cards are reserved for that player

#### Scenario: Quick pick by the host
- **WHEN** the host requests a quick pick of 2 cards for Carmen during card selection
- **THEN** 2 available cards are reserved for Carmen, as if she had asked for them

#### Scenario: Not enough available cards
- **WHEN** a player requests more cards than are available
- **THEN** the request is rejected and no card is reserved

### Requirement: Physical card registration
The host SHALL be able to register a physical card for a player by providing its numbers, either typed in or read from a photo. The numbers SHALL be validated with the card structure rules. The registered card is held on paper by that player. Registration is only allowed while card selection is open.

#### Scenario: Valid physical card is registered
- **WHEN** the host registers a valid physical card for a player
- **THEN** the card is assigned to that player and held on paper

#### Scenario: Invalid physical card
- **WHEN** the host registers a physical card that breaks the card structure rules
- **THEN** the registration is rejected with the corresponding validation error

#### Scenario: Registering after drawing started
- **WHEN** the host registers a physical card while the game is drawing, paused or finished
- **THEN** the registration is rejected with a selection closed error
