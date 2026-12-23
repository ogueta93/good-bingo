## MODIFIED Requirements

### Requirement: Rejecting a claim
While the game is drawing or paused, the host SHALL be able to reject any waiting claim. A rejected claim SHALL no longer wait, SHALL NOT be selectable as a winner and SHALL NOT change the figure, the prizes or the game phase. When a claim is rejected, the marks of its card, if it is not held on paper, SHALL be corrected by unmarking every marked number that has not been drawn; drawn numbers the player left unmarked SHALL stay unmarked, so the correction never marks for the player. Each unmarked number SHALL be told to the holder. The player SHALL be able to claim again for the same card and figure later.

#### Scenario: Host rejects a wrong line
- **WHEN** the host rejects Ana's incorrect line claim
- **THEN** the claim is recorded as rejected, the line stays open and the game can be resumed

#### Scenario: Claiming again after a rejection
- **WHEN** Ana's line claim for card 12 was rejected and she claims line again for card 12 after more balls
- **THEN** a new claim is recorded for card 12 at the new draw position and waits for the host

#### Scenario: Rejecting a claim that no longer waits
- **WHEN** the host rejects a claim that was already won, discarded or rejected
- **THEN** the rejection is refused with an invalid claim error

#### Scenario: Marks corrected after a rejection
- **WHEN** Ana marked 7, 14, 33 and 51 on card 12, of which only 14 has been drawn, and 52 has also been drawn on that card without being marked, and the host rejects her line claim
- **THEN** card 12 has only 14 marked, 52 stays unmarked, and Ana's devices are told that 7, 33 and 51 were unmarked

