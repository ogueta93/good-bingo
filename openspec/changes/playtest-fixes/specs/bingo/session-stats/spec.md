## MODIFIED Requirements

### Requirement: Game records
When a game finishes, the session SHALL keep a record of it with its number within the session, card price, prize pool, draw history, the cards that took part with their holders, the winners of each figure with their amounts, and the host share. A correction of the finished game SHALL replace its record.

#### Scenario: Record after a game
- **WHEN** the second game of a session finishes
- **THEN** the session holds a record for game 2 with its pool, draw history, participating cards, winners and host share

#### Scenario: Record after a correction
- **WHEN** the host changes the bingo winner of finished game 2
- **THEN** the record of game 2 includes the new winners, and no other record of game 2 exists
