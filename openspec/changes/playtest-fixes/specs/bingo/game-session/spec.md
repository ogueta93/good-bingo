## MODIFIED Requirements

### Requirement: Drum empty
If all 90 balls have been drawn, the drum SHALL stay empty and the host SHALL still be able to resolve pending claims until the bingo is resolved.

#### Scenario: Drum empty with pending bingo claims
- **WHEN** all balls have been drawn and bingo claims are pending
- **THEN** the host can resolve the bingo

## ADDED Requirements

### Requirement: Session currency
Each session SHALL have a currency, euro, US dollar or pound sterling, chosen when it is created and euro when none is chosen. The host SHALL be able to change it together with the other settings while card selection is open. The currency only names the unit of every amount; it SHALL NOT change any amount.

#### Scenario: Game in pounds
- **WHEN** the host creates a session in pounds with a card price of 1.50
- **THEN** the session's prices, pool and prizes are in pounds

#### Scenario: Changing the currency after drawing started
- **WHEN** the host changes the currency while the game is drawing
- **THEN** the request is rejected with an invalid session state error
