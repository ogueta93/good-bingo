## ADDED Requirements

### Requirement: Players' game box in the protocol
The public view SHALL say whether the players' game box is visible, and it SHALL be visible when a session is created. A host command SHALL change it in any phase until the session is closed, and every change SHALL be announced to all devices. The choice SHALL stay from game to game, after aborting a game and after a server restart. Sessions stored before this command existed SHALL be restored with the box visible.

#### Scenario: Change announced
- **WHEN** a host sends `setPlayerStage` with `visible` false while a game is drawing
- **THEN** every connected device receives `playerStageChanged` with `visible` false

#### Scenario: Joining later
- **WHEN** a player joins after the host turned the box off
- **THEN** their first view says the box is not visible

#### Scenario: Player tries to change it
- **WHEN** a player sends `setPlayerStage`
- **THEN** the command is rejected with a forbidden error and nothing changes

#### Scenario: Closed session
- **WHEN** a host sends `setPlayerStage` after closing the session
- **THEN** the command is rejected with a session closed error

#### Scenario: Server restart
- **WHEN** the server restarts after the host turned the box off
- **THEN** the restored session still has it turned off
