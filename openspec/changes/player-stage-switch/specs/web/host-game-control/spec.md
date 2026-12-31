## ADDED Requirements

### Requirement: Switch for the players' game box
The title row of the host's game box SHALL offer, in every phase until the session is closed, an icon button that turns the game box of all the players, with the drum and the board, on or off. It SHALL show whether the box is on, have an accessible name that says what it controls, and confirm each change with a short notice. It SHALL follow changes made from another host controller. It SHALL NOT change what the host and the display see.

#### Scenario: Turning it off during a game
- **WHEN** the host taps the switch while a game is drawing
- **THEN** the game box disappears from every player's phone, a notice confirms it to the host, and the host still sees the drum

#### Scenario: Turning it off before the game
- **WHEN** the host taps the switch during card selection and then starts the drawing
- **THEN** players follow the game without the game box from the first ball

#### Scenario: Two host controllers
- **WHEN** one host controller turns the box off
- **THEN** the switch of the other one shows it as off

### Requirement: Host title row on narrow phones
The title row of the host's game box SHALL fit all its controls without horizontal scrolling on phones from 320 px wide, in every phase.

#### Scenario: Narrow phone
- **WHEN** the host shows the standings during a game on a phone 320 px wide
- **THEN** the switch, the view buttons and the abort button can all be tapped without horizontal scrolling
