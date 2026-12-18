# Spec Delta

## MODIFIED Requirements

### Requirement: Claim announcements on the display
While a claim waits for the host, the display SHALL show a large announcement with the player's name and the figure, for example "Ana claims line!". If several claims are waiting, it SHALL name all of them. The announcement SHALL disappear when no claim is waiting. When the host rejects a claim, the display SHALL say for a few seconds that the player's claim was not correct.

#### Scenario: Claim waiting
- **WHEN** Ana claims bingo
- **THEN** the display announces that Ana claims bingo until the host resolves or rejects it

#### Scenario: Rejected claim
- **WHEN** the host rejects Ana's claim and no other claim is waiting
- **THEN** the claim announcement disappears, the display says that Ana's bingo was not correct, and then the draw is shown again
