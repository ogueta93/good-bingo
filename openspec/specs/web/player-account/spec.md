# web/player-account Specification

## Purpose

Defines what players manage about themselves on the player screen: their name, resting from a game, and leaving the session for good.

## Requirements

### Requirement: Renaming oneself
While the session is open, the player SHALL be able to change their own name. The name SHALL be trimmed and have between 1 and 20 characters. A name already used by another player SHALL be rejected with the translated message, and the previous name SHALL stay.

#### Scenario: New name
- **WHEN** the player renames themselves to "Abuela Rosa"
- **THEN** the player screen and the host's player list show "Abuela Rosa"

#### Scenario: Name taken
- **WHEN** the player tries the name of another player
- **THEN** the screen shows the translated "name taken" message and keeps the old name

### Requirement: Resting
While card selection is open, the player SHALL be able to rest from the upcoming game, and to stop resting. While resting, their cards stay reserved, but they do not play and are not charged. The screen SHALL say clearly that the player is resting. The host SHALL also be able to change this, and the player screen SHALL follow the change.

#### Scenario: Resting before the game
- **WHEN** the player chooses to rest during card selection
- **THEN** the screen says they are resting, their cards are marked as not playing and they owe nothing

#### Scenario: Host ends the rest
- **WHEN** the host clears the player's resting
- **THEN** the player screen shows the player as playing again

#### Scenario: During the drawing
- **WHEN** the game is drawing
- **THEN** the player cannot start or stop resting

### Requirement: Leaving the session
While no game is drawing or paused, the player SHALL be able to leave the session for good, after confirming. The confirmation SHALL say that their digital cards will be released and that they cannot come back with this access. After leaving, the device SHALL forget the access and return to the entry screen. This is different from leaving on this device, which only forgets the access and keeps the player in the session.

#### Scenario: Leaving between games
- **WHEN** a player leaves the session after a game finished and confirms
- **THEN** the player disappears from the host's player list, their digital cards become available, and their phone shows the entry screen

#### Scenario: During the drawing
- **WHEN** the game is drawing
- **THEN** leaving the session is not offered

#### Scenario: Two ways to leave
- **WHEN** the player opens the leave options
- **THEN** leaving on this device and leaving the session are offered as separate actions with different explanations
