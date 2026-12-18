# Spec Delta

## MODIFIED Requirements

### Requirement: Unclaimed line prize
Bingo can only be claimed once the line is resolved, so a game can only end without a line winner when the host corrects a finished game and leaves the line without winners. In that case the line prize SHALL be added to the bingo prize before splitting it.

#### Scenario: Bingo before any line
- **WHEN** the line prize is 20.00 €, the bingo prize is 70.00 € and the host corrects a finished game leaving the line without winners
- **THEN** the bingo winners split 90.00 €
