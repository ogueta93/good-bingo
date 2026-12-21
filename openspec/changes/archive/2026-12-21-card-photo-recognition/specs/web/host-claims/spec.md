## ADDED Requirements

### Requirement: Unclaimed complete cards
While a game is drawing or paused, the host controller SHALL find every card of the game, digital or on paper, whose open figure is complete with the drawn balls and has no waiting claim. Each SHALL appear in the claims banner with the player, the figure and the card, and the banner SHALL offer to review the claims even when nobody has claimed. Unclaimed cards SHALL not pause automatic drawing, and only the host SHALL see them.

#### Scenario: Paper player with the line
- **WHEN** Carmen's paper card completes the line and nobody has claimed
- **THEN** the host controller shows that Carmen has the line unclaimed on her card and offers to review the claims, while automatic drawing keeps going

### Requirement: Claiming on a player's behalf
The review window SHALL list the unclaimed complete cards under their figure, apart from the claims, each with its card against the drawn balls and a "Claim on their behalf" action. It sends a claim for that card, which then waits like any other claim and counts at the current ball.

#### Scenario: Claiming on a player's behalf
- **WHEN** the host taps "Claim on their behalf" for Carmen's card
- **THEN** Carmen's line claim appears as waiting with its verdict, it is announced like any other claim, and her card is no longer listed as unclaimed

#### Scenario: Digital player claims first
- **WHEN** Diego's digital card completes the line and Diego claims it
- **THEN** his card is listed only as a waiting claim, not as unclaimed

#### Scenario: Line resolved
- **WHEN** the line is resolved
- **THEN** cards with only the line complete are no longer listed, and cards with the bingo complete are
