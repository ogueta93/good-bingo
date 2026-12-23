## MODIFIED Requirements

### Requirement: Prize figures in the host's game box
During card selection, the host's game box SHALL show the line prize and the bingo prize, for a single winner, next to the cards and pool counters, updated with every payment change. The four figures SHALL share one row in a stat strip like the player's, on every screen width: on narrow phones the amounts shrink to fit their column and drop their icons rather than wrap onto a second row.

#### Scenario: Paying changes the prizes
- **WHEN** the host marks a player with two cards at €1.00 as paid, with 20 % for the line
- **THEN** the line prize goes up by €0.40 at once

#### Scenario: Narrow phone
- **WHEN** the host controller is opened on a phone 320 px wide during card selection
- **THEN** cards, pool, line and bingo are shown side by side in one row

## ADDED Requirements

### Requirement: Aborting the game
While a game is drawing or paused, the host's game box SHALL offer an "Abort game" button, styled as a danger action. It SHALL ask for confirmation, explaining that the game goes back to card selection, that players keep their cards and payments and that any prize won in it is cancelled. After the abort, the host's game box SHALL show card selection for the same game number.

#### Scenario: Aborting after confirming
- **WHEN** the host taps "Abort game" during game 2 and confirms
- **THEN** the game box shows card selection for game 2 with the paid players still marked as paid

#### Scenario: Abort cancelled
- **WHEN** the host taps "Abort game" and cancels the confirmation
- **THEN** the game keeps drawing
