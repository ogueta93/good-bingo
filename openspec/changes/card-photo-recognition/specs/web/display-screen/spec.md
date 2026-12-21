## ADDED Requirements

### Requirement: Aborted game announced
When the host aborts a game, the display SHALL show a banner for a few seconds saying the game was cancelled and goes back to card selection, and then show the card selection invitation.

#### Scenario: Game aborted
- **WHEN** the host aborts game 2
- **THEN** the display shows "Game 2 cancelled: back to choosing cards", which disappears after a few seconds over the card selection invitation
