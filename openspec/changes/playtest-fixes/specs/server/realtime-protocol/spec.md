## MODIFIED Requirements

### Requirement: Public view
Every role SHALL see the public view: session configuration, game number and phase, auto-draw state, player nicknames with their number of cards, connection status, whether they rest and whether they have a linked device, drawn balls in order, line and bingo status, claims with their status, line/bingo progress per player, the last settlement and session statistics, including players who left marked as such.

#### Scenario: Player sees the drum view
- **WHEN** a player switches to the drum view
- **THEN** the data needed is already part of the player's view without extra permissions

#### Scenario: Resting player is visible
- **WHEN** Diego rests for the upcoming game
- **THEN** every device sees Diego marked as resting

## ADDED Requirements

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
