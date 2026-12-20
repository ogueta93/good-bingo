## MODIFIED Requirements

### Requirement: Win probability
While a game is drawing, the system SHALL estimate for each participating player the probability of winning the line (while it is open) and the bingo, from the drawn balls, the remaining balls and all cards in play. Only the cards of players who paid for the game are in play. A player's probability counts any of their cards finishing the figure first; several of their own cards finishing on the same ball count once, and ties between players are shared equally.

#### Scenario: Probabilities add up to 100%
- **WHEN** the probabilities of all players are estimated for an open figure
- **THEN** their sum is 100%

#### Scenario: More cards, higher probability
- **WHEN** no ball has been drawn and one player holds 24 of 100 cards in play
- **THEN** that player's probability of winning the bingo is approximately 24%

#### Scenario: Only one card has completed the figure
- **WHEN** exactly one card in play has completed the line
- **THEN** its player's line probability is 100% and every other player's is 0%

#### Scenario: Several cards completed the figure
- **WHEN** two cards held by different players have completed the bingo
- **THEN** each of those players has a bingo probability of 50%

#### Scenario: Probability is recomputed after each ball
- **WHEN** a ball is drawn
- **THEN** the probabilities are estimated again with the updated drum

#### Scenario: Resolved line has no probability
- **WHEN** the line has been resolved
- **THEN** only bingo probabilities are reported

#### Scenario: Probability does not award prizes
- **WHEN** a player's probability reaches 100% and the player does not claim
- **THEN** no prize is awarded and another player may still win by claiming

#### Scenario: Own cards finishing together
- **WHEN** two of Ana's cards and one of Leo's complete the line on the same ball
- **THEN** Ana and Leo each get half of that outcome

### Requirement: Pausing for arbitration
Pausing SHALL only exist while automatic drawing is on: the host SHALL be able to pause the game at any time during the drawing phase while automatic drawing is on, and to resume a paused game. While paused, no ball SHALL be drawn. With manual drawing the game is never paused, because the host already decides when each ball is drawn; a pause request SHALL be rejected with an invalid session state error.

#### Scenario: Host pauses the game
- **WHEN** the host pauses the game
- **THEN** further draws are rejected until the host resumes

#### Scenario: Pause with manual drawing
- **WHEN** automatic drawing is off and the host tries to pause the game
- **THEN** the request is rejected with an invalid session state error and the game keeps drawing

### Requirement: Host arbitration
While the game is drawing or paused, the host SHALL resolve the waiting correct claims of a figure by choosing one or more of them as winners. The system SHALL suggest as winners the correct claims with the earliest draw position. Only correct claims SHALL be selectable. Waiting incorrect claims of the figure SHALL be discarded when it is resolved.

#### Scenario: Earlier claim is suggested
- **WHEN** Diego's correct line claim was made at draw position 9 and Alejandro's at draw position 10
- **THEN** the system suggests Diego's claim as the only winner

#### Scenario: Claims at the same ball are suggested together
- **WHEN** two correct line claims were made at the same draw position
- **THEN** the system suggests both claims as winners

#### Scenario: Host chooses winners
- **WHEN** the host selects one or more correct claims as winners of a figure
- **THEN** the figure is resolved with those winners, and the remaining waiting claims of that figure are discarded

#### Scenario: Selecting an invalid claim
- **WHEN** the host selects an incorrect claim as winner
- **THEN** the resolution is rejected with a claim not correct error and the figure stays open

#### Scenario: Resolving with manual drawing
- **WHEN** automatic drawing is off and a correct line claim is waiting
- **THEN** the host resolves the line without pausing the game

### Requirement: Manual marking
While the game is drawing, a player SHALL be able to mark and unmark any number of their own cards that are not held on paper, whether or not it has been drawn. While one of their claims for a card waits for the host, that card SHALL NOT be marked or unmarked. Marks SHALL NOT decide whether a claim is correct.

#### Scenario: Marking a drawn number
- **WHEN** a player marks a drawn number that is on their card
- **THEN** the number is recorded as marked on that card

#### Scenario: Marking an undrawn number
- **WHEN** a player marks a number on their card that has not been drawn
- **THEN** the number is recorded as marked on that card

#### Scenario: Marking a number not on the card
- **WHEN** a player marks a number that is not on the card
- **THEN** the mark is rejected with a number not on card error

#### Scenario: Marking another player's card
- **WHEN** a player marks a number on a card they do not hold
- **THEN** the mark is rejected with a card not owned error

#### Scenario: Unmarking a number
- **WHEN** a player unmarks a previously marked number
- **THEN** the number is no longer marked on that card

#### Scenario: Marking a card held on paper
- **WHEN** a player marks a number on a card they hold on paper
- **THEN** the mark is rejected with a physical card not markable error


#### Scenario: Marking a card under review
- **WHEN** a player marks or unmarks a number on a card whose claim waits for the host
- **THEN** the change is rejected with a card under review error and the marks stay as they were

#### Scenario: Marking after the review
- **WHEN** the host rejects the claim of that card
- **THEN** the player can mark and unmark the card again

### Requirement: Rejecting a claim
While the game is drawing or paused, the host SHALL be able to reject any waiting claim. A rejected claim SHALL no longer wait, SHALL NOT be selectable as a winner and SHALL NOT change the figure, the prizes or the game phase. When a claim is rejected, the marks of its card, if it is not held on paper, SHALL be corrected so that exactly the drawn numbers on the card are marked, and each corrected number SHALL be told to the holder as marked or unmarked. The player SHALL be able to claim again for the same card and figure later.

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
- **THEN** card 12 has exactly 14 and 52 marked, and Ana's devices are told that 7, 33 and 51 were unmarked and 52 was marked

## ADDED Requirements

### Requirement: No ball while claims wait
While any claim is waiting for the host's review, no ball SHALL be drawn: a draw request SHALL be rejected with a claims pending error, with manual or automatic drawing, until every waiting claim has been resolved or discarded.

#### Scenario: Drawing with a waiting claim
- **WHEN** automatic drawing is off, Diego's line claim is waiting and the host asks for the next ball
- **THEN** the draw is rejected with a claims pending error and no ball comes out

#### Scenario: Drawing after the review
- **WHEN** the host discards Diego's claim and no other claim is waiting
- **THEN** the host can draw the next ball

### Requirement: Claims keep the caller's marks
Each claim SHALL record the numbers marked on its card at the moment it is made. Recording them SHALL NOT change whether the claim is correct, which still depends only on the drawn balls.

#### Scenario: Marks recorded with the claim
- **WHEN** Pablo claims line for card 1 with 1, 28, 30, 57 and 60 marked
- **THEN** the claim records those five numbers as its marks
