## MODIFIED Requirements

### Requirement: Claim submission
While the game is drawing, a player SHALL be able to claim the line while it is open, and the bingo once the line is resolved, for one of their cards not held on paper. The host SHALL be able to claim for any card of the game, and only the host SHALL claim for cards held on paper. Each claim SHALL record:
- the card and the figure;
- the draw position of the last ball drawn when it was made;
- its verdict.

A claim for a card that already has a waiting claim for the same figure SHALL be rejected with a card under review error, whoever makes it, so a card is never paid twice. Every accepted claim SHALL wait for the host, whatever its verdict.

#### Scenario: Claim records the current ball
- **WHEN** a player claims line after the 9th ball has been drawn
- **THEN** the claim is recorded with draw position 9

#### Scenario: Host claims for a physical card
- **WHEN** the line is resolved and the host claims bingo for a card held on paper
- **THEN** the claim is recorded for that card and waits for the host

#### Scenario: Player claims for a physical card
- **WHEN** a player tries to claim for a card held on paper
- **THEN** the claim is rejected with a host-only claim error

#### Scenario: Line claim after line is closed
- **WHEN** a player claims line after the line prize has been resolved
- **THEN** the claim is rejected with a figure closed error

#### Scenario: Claims do not stop the draw
- **WHEN** a claim is waiting and the host has not paused the game
- **THEN** the host can keep drawing balls

#### Scenario: Host and player claim the same card
- **WHEN** Ana's line claim for card 12 waits and the host claims line for card 12
- **THEN** the second claim is rejected with a card under review error and only Ana's claim waits

#### Scenario: Claiming again after a rejection
- **WHEN** the host rejects Ana's line claim for card 12 and she claims line for it again
- **THEN** the new claim is accepted and waits for the host
