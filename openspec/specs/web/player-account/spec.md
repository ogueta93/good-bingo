# web/player-account Specification

## Purpose

Defines what players manage about themselves on the player screen: their name, resting from a game, and leaving the session for good.

## Requirements

### Requirement: Renaming oneself
While the session is open and no game is drawing or paused, the player SHALL be able to change their own name. The name SHALL be trimmed and have between 1 and 14 characters. A name already used by another player SHALL be rejected with the translated message, and the previous name SHALL stay. While a game is drawing or paused, the name SHALL be shown but not editable, and the screen SHALL say it can only change while no game is being played.

#### Scenario: New name
- **WHEN** the player renames themselves to "Abuela Rosa"
- **THEN** the player screen and the host's player list show "Abuela Rosa"

#### Scenario: Name taken
- **WHEN** the player tries the name of another player
- **THEN** the screen shows the translated "name taken" message and keeps the old name

#### Scenario: During the drawing
- **WHEN** a game is drawing or paused
- **THEN** the player cannot change their name and the screen says why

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

### Requirement: Rest and leave always at hand
Resting and leaving SHALL be offered from two buttons in the player screen's top bar, present on every tab, and not inside the me tab. The rest button SHALL show whether the player is resting. It SHALL open a dialog that explains what resting means and lets the player start or stop resting, or says why it cannot change now. The leave button SHALL open a dialog that offers leaving on this device and leaving the session as separate choices, each with its explanation; leaving the session SHALL still ask for confirmation.

#### Scenario: Resting from the results tab
- **WHEN** a player on the results tab during card selection taps rest and confirms in the dialog
- **THEN** the player rests and the rest button shows that they are resting

#### Scenario: Rest during the draw
- **WHEN** a resting player taps the rest button while the game is drawing
- **THEN** the dialog says they are resting and that it can only change while cards are being chosen

#### Scenario: Leaving on this device
- **WHEN** a player taps leave and chooses leaving on this device
- **THEN** the device forgets the access and shows the entry screen, and the player stays in the session

### Requirement: Choosing a card style
While no game is drawing or paused, the player SHALL be able to choose the style of their cards among every available style, seeing each style as a small preview card. The chosen style SHALL be marked, and the player's cards, and the available cards they browse, SHALL switch to it at once on every screen that shows them.

#### Scenario: Choosing a style
- **WHEN** the player chooses the deck of cards style
- **THEN** the style is marked as chosen and their cards show the deck of cards frame

#### Scenario: During the drawing
- **WHEN** a game is drawing or paused
- **THEN** the styles are shown but cannot be chosen, and the screen says the style can only change while no game is being played

### Requirement: Notices of the Game Master's changes
When the Game Master renames a player, sets or clears their resting, marks or unmarks their payment, gives them cards or removes their cards, the player's phone SHALL show one floating notice per change saying what changed, one at a time for a few seconds each, with a close button that dismisses it at once. Other events arriving with or after the change SHALL not repeat its notice. The player's own changes SHALL not show a notice.

#### Scenario: Card given by the Game Master
- **WHEN** the Game Master adds a random card to Ana during card selection
- **THEN** Ana's phone shows "The Game Master gave you 1 card" once, even though several events about that card arrive

#### Scenario: Closing a notice
- **WHEN** Ana taps the close button of a notice
- **THEN** the notice disappears and the next pending one, if any, is shown

#### Scenario: Own change
- **WHEN** Ana releases one of her cards
- **THEN** her phone shows no notice about it

### Requirement: Paying shown to the player
During card selection the player's counter SHALL read "You owe" in red until the Game Master marks them as paid, and "Paid" in green afterwards. An unpaid player with cards SHALL be told how much to pay and that whoever does not pay does not play; a paid player SHALL be told to ask the Game Master to undo the payment to change cards, and SHALL not be offered taking, releasing cards or resting.

#### Scenario: Paid player
- **WHEN** the Game Master marks Ana as paid
- **THEN** her phone shows "Paid" and hides the card buttons

### Requirement: Game start notice
When the drawing starts, the player's phone SHALL show a floating notice, closable like the Game Master's notices: a good-luck message for a player taking part, or a message saying they are not playing this game otherwise.

#### Scenario: Unpaid player
- **WHEN** the drawing starts and Bea did not pay
- **THEN** her phone shows that the game has started and she is not playing this one
