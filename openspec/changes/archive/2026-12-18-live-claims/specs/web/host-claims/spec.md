# Spec Delta

## MODIFIED Requirements

### Requirement: Pending claims stand out
When a claim is waiting, the host controller SHALL show it on every section of the screen with:
- the player, the figure and the ball at which it was made;
- its verdict, correct or incorrect, shown with both a color and a word.

It SHALL also offer to pause the game with one tap.

#### Scenario: Player calls line
- **WHEN** Diego claims line while the game is drawing
- **THEN** the host controller shows that Diego claims line, whether the claim is correct, and offers to pause

#### Scenario: Claim during automatic drawing
- **WHEN** a claim arrives while automatic drawing is on
- **THEN** the claim is shown with its verdict, and pausing stops the countdown

#### Scenario: Wrong claim
- **WHEN** Ana claims bingo with a number that has not come out
- **THEN** the host controller shows Ana's claim marked as incorrect

### Requirement: Arbitration
While the game is paused, the host controller SHALL list the waiting claims of each open figure. Each claim SHALL show:
- its card, with the drawn numbers highlighted;
- the ball at which it was made;
- its verdict.

Selection rules:
- only correct claims SHALL be selectable;
- the correct claims the server suggests as winners SHALL be selected by default;
- the host SHALL be able to change the selection and resolve the figure with at least one claim selected.

Each claim SHALL offer a discard action that rejects it.

#### Scenario: Suggested winner
- **WHEN** Diego claimed line correctly at ball 9 and Alejandro at ball 10, and the host opens the line claims
- **THEN** Diego's claim is selected and Alejandro's is not

#### Scenario: Tie
- **WHEN** two players claimed bingo correctly at the same ball
- **THEN** both claims are selected, and resolving pays both of them

#### Scenario: Nothing selected
- **WHEN** the host deselects every claim
- **THEN** resolving is not offered

#### Scenario: Invalid claim selected
- **WHEN** a waiting claim is incorrect
- **THEN** it cannot be selected, and the host controller says it cannot win

#### Scenario: Discarding a wrong claim
- **WHEN** the host discards Ana's incorrect line claim and no other claim is waiting
- **THEN** the claim is shown as rejected, the line stays open, and the host controller offers resuming

### Requirement: Claiming for a card
While the game is drawing or paused, the host SHALL be able to claim the line while it is open, or the bingo once the line is resolved, for any card of the game, choosing the player and then the card. Cards held on paper SHALL be claimable only this way. The host controller SHALL show the chosen card against the drawn balls before sending the claim. The claim SHALL then wait like any other, with its verdict.

#### Scenario: Paper player calls bingo
- **WHEN** the line is resolved, Carmen, who plays on paper, shouts bingo, and the host claims bingo for her card
- **THEN** Carmen's bingo claim appears as waiting, with its verdict

#### Scenario: Closed figure
- **WHEN** the line is still open
- **THEN** the host controller only offers claiming the line

#### Scenario: Card without the figure
- **WHEN** the host claims bingo for a card that does not have all 15 numbers drawn
- **THEN** the claim appears as waiting and marked as incorrect, so the host can discard it
