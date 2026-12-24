## MODIFIED Requirements

### Requirement: Next game and closing
After a game finishes, the host SHALL be able to open the next game. While no game is drawing or paused, the host SHALL be offered two ways to end the session, each after confirming it:
- **Close session**: closes the session for good, with no awards gala;
- **Awards gala**: closes the session and starts the awards gala on the TV. It SHALL be offered only when at least one game has finished, and SHALL stand out as the festive choice.

Both confirmations SHALL warn that closing cannot be undone, and the gala one SHALL say that the gala will start on the TV. Once the session is closed, the host controller SHALL show it as closed and offer no game controls.

#### Scenario: Next game
- **WHEN** the host opens the next game after game 1 finishes
- **THEN** game 2 starts in card selection and players keep their cards

#### Scenario: Closing confirmed
- **WHEN** the host confirms closing the session
- **THEN** every device shows the session as closed, no gala plays and the host controller offers no game controls

#### Scenario: Closing with the gala
- **WHEN** the host confirms closing with the awards gala after two finished games
- **THEN** the session is closed and the TV starts the awards gala

#### Scenario: No gala before a finished game
- **WHEN** the host is in card selection of the first game
- **THEN** only the plain close is offered

#### Scenario: Closing cancelled
- **WHEN** the host cancels the closing confirmation
- **THEN** the session stays open
