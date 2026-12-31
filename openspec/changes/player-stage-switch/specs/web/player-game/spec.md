## ADDED Requirements

### Requirement: Game box turned off by the host
While the host has the players' game box turned off, the player's game tab SHALL NOT show any part of it, including its title, buttons, last ball and countdown, and SHALL offer no control to bring it back. The cards SHALL take all its space, in portrait and landscape and in every card view. On large screens the carousel SHALL keep its card no wider than with the box on, centred. The strip under the top bar, the paused notice, marking and claiming SHALL work as with the box on.

#### Scenario: Turned off during the draw
- **WHEN** the host turns the box off while Ana follows the draw on a 390 by 844 phone
- **THEN** the box disappears, her first card starts right below the heading of her cards under the top strip, and her marks are kept

#### Scenario: Phone held sideways
- **WHEN** the box is off and a player holds an 844×390 phone in landscape
- **THEN** the cards take the full width, with no empty column

#### Scenario: New ball with the box off
- **WHEN** a ball is drawn while the box is off
- **THEN** the balls count in the top strip goes up and the number of the ball is not shown

#### Scenario: Paused with the box off
- **WHEN** the game is paused while the box is off
- **THEN** the paused notice floats just above the bottom bar

### Requirement: Not taking part with the game box off
While the host has the players' game box turned off, a player who is not taking part SHALL see, in the place of the cards, a notice saying so and that the draw can be followed on the TV.

#### Scenario: Not taking part with the box off
- **WHEN** a resting player opens the game tab while the box is off
- **THEN** they see a notice that they are not playing this game and can follow the draw on the TV

### Requirement: Game box changes during the game
Turning the players' game box off or on SHALL take effect on every phone at once, without reloading and without losing marks. When it is turned on again, it SHALL come back with the view and size the player had chosen on the device.

#### Scenario: Turned on again
- **WHEN** a player had chosen the board at the small size and the host turns the box off and on
- **THEN** the box comes back showing the board at the small size


## MODIFIED Requirements

### Requirement: Following the draw
While the game is drawing or paused, the player screen SHALL show how many balls have been drawn out of 90 and the prize pool. Unless the host has turned the players' game box off, it SHALL also show:
- the game phase;
- the last ball drawn;
- a board of the numbers 1 to 90 with the drawn ones highlighted.

A newly drawn ball SHALL reach the player screen without the player doing anything. While the game is paused, the screen SHALL say that the host is reviewing.

#### Scenario: New ball
- **WHEN** the host draws ball 42 with the players' game box on
- **THEN** every player screen shows 42 as the last ball, the drawn count goes up by one and 42 is highlighted on the board

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** the player screen says the game is paused while the host reviews claims

#### Scenario: Not taking part
- **WHEN** the drawing starts and the player holds no cards or is resting
- **THEN** the player screen follows the draw and says the player is not taking part in this game
