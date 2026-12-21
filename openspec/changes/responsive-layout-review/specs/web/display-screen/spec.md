## ADDED Requirements

### Requirement: Legible display on every screen
On the TV, the prize table and the winners' names SHALL use text that grows with the screen and reads from across the room, and player names SHALL never break letter by letter; a name that does not fit SHALL be shortened with an ellipsis. On screens around 1024×768 the board and the standings SHALL share the width in balance.

#### Scenario: Prize table on a TV
- **WHEN** the game finishes on a 1920×1080 TV
- **THEN** the prize table text is as large as the other headings of the results and no card owner name is cut mid-word

#### Scenario: Board and standings on a small TV
- **WHEN** the game is drawing on a 1024×600 landscape screen
- **THEN** the board, the standings and the prizes are all visible without scrolling

### Requirement: Minimum screen for TV mode
TV mode SHALL need a landscape screen of at least 1024×600 CSS pixels. On a smaller or portrait screen it SHALL cover the display with a notice that states the minimum size and offers to go fullscreen (when the browser allows it) and to leave TV mode, which asks for the usual confirmation. The notice SHALL disappear by itself as soon as the screen meets the minimum (turning the device, enlarging the window or going fullscreen), without leaving the session.

#### Scenario: Phone in landscape
- **WHEN** a device of 740×360 opens TV mode
- **THEN** a notice covers the display stating that TV mode needs at least 1024×600, with buttons to go fullscreen and to leave TV mode

#### Scenario: Portrait screen
- **WHEN** the display is a 768×1024 portrait screen
- **THEN** the notice covers the display

#### Scenario: Window enlarged
- **WHEN** the notice is shown and the window grows to 1280×720
- **THEN** the notice disappears and the display shows the game, still connected

#### Scenario: Leaving TV mode from the notice
- **WHEN** the user presses the leave button of the notice
- **THEN** the usual leave confirmation opens
