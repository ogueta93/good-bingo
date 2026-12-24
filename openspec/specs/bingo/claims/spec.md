# bingo/claims Specification

## Purpose

Defines how players mark numbers on their cards, how line and bingo progress is reported, and how line and bingo claims are submitted, validated and arbitrated by the host.

## Requirements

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

### Requirement: Line and bingo progress
The system SHALL report, for each card and for each player, the line progress and bingo progress as whole percentages based on drawn numbers, regardless of marks. A player's progress SHALL be that of their best card.

#### Scenario: Card line progress
- **WHEN** the most complete row of a card has 4 of its 5 numbers drawn
- **THEN** the card's line progress is 80%

#### Scenario: Card bingo progress
- **WHEN** 9 of a card's 15 numbers have been drawn
- **THEN** the card's bingo progress is 60%

#### Scenario: Player progress uses the best card
- **WHEN** a player holds cards with line progress 40% and 80%
- **THEN** the player's line progress is 80%

#### Scenario: Complete figure does not award a prize
- **WHEN** a card reaches 100% line or bingo progress and nobody claims
- **THEN** no prize is awarded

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

### Requirement: Claim validity
The system SHALL give every claim a verdict when it is made:
- **correct** if, at its recorded draw position, the card has the figure complete with drawn numbers: a line needs one full row; a bingo needs all 15 numbers;
- **incorrect** otherwise.

The player's marks SHALL NOT change the verdict. An incorrect claim SHALL still wait for the host and SHALL NOT change the game until the host rejects it.

#### Scenario: Valid line claim
- **WHEN** a player claims line for a card with a row whose 5 numbers are drawn
- **THEN** the claim is correct

#### Scenario: Complete but unmarked row
- **WHEN** a player claims line for a card whose row is fully drawn but one number is not marked
- **THEN** the claim is correct, because the balls decide and not the marks

#### Scenario: Incomplete figure
- **WHEN** a player claims bingo for a card with 14 of 15 numbers drawn, after marking an undrawn number
- **THEN** the claim is incorrect and waits for the host

#### Scenario: Valid physical card claim
- **WHEN** the host claims line for a card held on paper with a fully drawn row
- **THEN** the claim is correct without any marks

#### Scenario: Invalid claim has no effect on the game
- **WHEN** an incorrect claim is submitted
- **THEN** it waits for the host as incorrect, and no prize or game state changes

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

### Requirement: Figure closing
Resolving the line SHALL close it for the rest of the game. Resolving the bingo SHALL close both figures and finish the game.

#### Scenario: Line resolved
- **WHEN** the host resolves the line
- **THEN** no further line claims are accepted and the game can be resumed

#### Scenario: Bingo resolved
- **WHEN** the host resolves the bingo
- **THEN** the game finishes

### Requirement: Bingo after the line
Bingo SHALL be claimable only once the line has been resolved. While the line is open, a bingo claim from a player or a host SHALL be rejected with a line still open error.

#### Scenario: Bingo claimed before the line
- **WHEN** a player claims bingo while the line is still open
- **THEN** the claim is rejected with a line still open error and no claim is recorded

#### Scenario: Bingo after the line is won
- **WHEN** the host has resolved the line and a player claims bingo
- **THEN** the bingo claim is recorded and waits for the host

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
