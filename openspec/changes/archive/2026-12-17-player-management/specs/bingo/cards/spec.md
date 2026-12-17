# Spec Delta

## MODIFIED Requirements

### Requirement: Physical card registration
The host SHALL be able to register a physical card for a player by providing its numbers, either typed in or read from a photo. The numbers SHALL be validated with the card structure rules. The registered card is held on paper by that player. Registration is allowed while card selection is open, and in the current game as defined by game corrections.

#### Scenario: Valid physical card is registered
- **WHEN** the host registers a valid physical card for a player
- **THEN** the card is assigned to that player and held on paper

#### Scenario: Invalid physical card
- **WHEN** the host registers a physical card that breaks the card structure rules
- **THEN** the registration is rejected with the corresponding validation error

### Requirement: Physical card uniqueness
Registering a physical card SHALL look up its 15 numbers among the cards of the session. If they match an available pool card, that same card SHALL be assigned to the player and held on paper. If they match no card, a new card with paper origin SHALL be created. If they match a card held by any player, the registration SHALL be rejected so the person can pick another paper card.

#### Scenario: Card already held by another player
- **WHEN** the host registers a physical card whose numbers match a card held by another player
- **THEN** the registration is rejected with a card held error and nothing changes

#### Scenario: Card matches an available pool card
- **WHEN** the host registers a physical card whose numbers match available pool card 42
- **THEN** card 42 is assigned to the player and held on paper
- **AND** card 42 is no longer available to any player

#### Scenario: Card matches no card of the session
- **WHEN** the host registers a physical card whose numbers match no card of the session
- **THEN** a new card with paper origin and a new card identifier is assigned to the player

### Requirement: Physical cards are not offered to other players
Cards with paper origin SHALL never appear among the cards available for reservation.

#### Scenario: Pool listing excludes physical cards
- **WHEN** a player lists the available cards
- **THEN** no card with paper origin is included

### Requirement: Releasing a physical card
A card held on paper SHALL be releasable by its holder or by the host. A released pool card SHALL become available to any player again. A released card with paper origin SHALL become inactive: it is not available to anyone and can only be used again if the host registers it again.

#### Scenario: Released physical card is not available
- **WHEN** a card with paper origin is released
- **THEN** the card is no longer held by the player and does not appear among available cards

#### Scenario: Released paper-held pool card is available again
- **WHEN** a pool card held on paper is released
- **THEN** it becomes available to any player

#### Scenario: Re-registering a released physical card
- **WHEN** the host registers again the numbers of an inactive card with paper origin for a player
- **THEN** the same card identity is reactivated and assigned to that player
