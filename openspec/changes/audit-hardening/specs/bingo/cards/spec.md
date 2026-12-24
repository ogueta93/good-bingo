## MODIFIED Requirements

### Requirement: Session card pool
When a game session is created, the system SHALL generate the session's card pool from the number of series configured by the host. The pool SHALL hold at most 100 series, counting those added later; asking for more SHALL be rejected with an invalid series count error and add nothing. The pool is shared by all games of the session. Every card SHALL have a unique card identifier within the session, and no two cards in the session SHALL contain the same 15 numbers.

#### Scenario: Pool size matches configuration
- **WHEN** a session is created with 20 series
- **THEN** the pool contains 120 cards grouped in 20 series

#### Scenario: Host adds series
- **WHEN** the host adds 5 series while card selection is open
- **THEN** 30 new available cards are added to the pool without changing existing cards

#### Scenario: Too many series
- **WHEN** a session is created with 101 series, or the host adds 5 series to a pool of 96
- **THEN** the request is rejected with an invalid series count error and no card is generated
