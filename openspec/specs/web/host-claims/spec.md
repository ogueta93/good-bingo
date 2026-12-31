# web/host-claims Specification

## Purpose

Defines how the host handles line and bingo claims from the host controller: noticing them, arbitrating them with the server's suggested winners, claiming on behalf of any card, and correcting the winners of a finished game.

## Requirements

### Requirement: Pending claims stand out
When a claim is waiting, the host controller SHALL show it in a banner floating over every section of the screen, above the bottom tab bar, without taking vertical space from the section, with:
- the player, the figure and the ball at which it was made;
- its verdict, correct or incorrect, shown with both a color and a word.

It SHALL also offer, with one tap, to review the claims. The end of the section SHALL stay reachable above the banner.

#### Scenario: Player calls line
- **WHEN** Diego claims line while the game is drawing
- **THEN** the host controller shows that Diego claims line, whether the claim is correct, and offers to review it, on whichever tab is open

#### Scenario: Claim during automatic drawing
- **WHEN** a claim arrives while automatic drawing is on
- **THEN** the game is paused, the countdown stops and the claim is shown with its verdict

#### Scenario: Wrong claim
- **WHEN** Ana claims bingo with a number that has not come out
- **THEN** the host controller shows Ana's claim marked as incorrect

### Requirement: Arbitration
Reviewing the claims SHALL open a window over the host controller, not a box inside the game section, listing the waiting claims of each open figure. The window SHALL close by itself once no claim is waiting, and the host SHALL be able to close it and open it again from the banner. Each claim SHALL show:
- its card, with the drawn numbers highlighted;
- the ball at which it was made;
- its verdict.

Selection rules:
- only correct claims SHALL be selectable;
- the correct claims the server suggests as winners SHALL be selected by default;
- the host SHALL be able to change the selection and resolve the figure with at least one claim selected.

Each claim SHALL offer a discard action that rejects it.

The action that resolves the figure with the selected claims and the action that closes the window SHALL sit side by side on one row fixed at the bottom of the window, always visible however far the list is scrolled, each with its own colour: green for resolving, grey for closing, apart from the pink of discarding a claim.

#### Scenario: Long list of claims
- **WHEN** five players have claimed line and the host scrolls down the review window on a phone
- **THEN** "Award line to the selected", in green, and "Close", in grey, stay on one row at the bottom of the window the whole time

#### Scenario: Review window
- **WHEN** the host taps review claims on the players tab
- **THEN** a window opens over the players tab with the waiting claims, and it closes by itself when the last one is resolved or discarded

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
- **THEN** the claim is shown as rejected, the line stays open, and the host controller offers resuming when automatic drawing paused the game, or drawing otherwise

### Requirement: After resolving
Resolving the line SHALL close it and leave the game as it was: paused and ready to resume with automatic drawing, or drawing with manual drawing. Resolving the bingo SHALL finish the game and show its results.

#### Scenario: Line resolved
- **WHEN** the host resolves the line
- **THEN** the line shows as closed and the host controller offers resuming, or drawing the next ball with manual drawing

#### Scenario: Bingo resolved
- **WHEN** the host resolves the bingo
- **THEN** the game shows as finished with its settlement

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

### Requirement: Correcting the winners
After a game finishes and until the next game opens, the host SHALL be able to replace its winners by choosing the line winning cards, possibly none, and at least one bingo winning card, among the cards of that game. Each card SHALL show whether its figure is complete with the game's drawn balls, and only complete cards SHALL be selectable. After the correction, the host controller SHALL show the recalculated settlement and session totals.

#### Scenario: Forgotten paper winner
- **WHEN** the host corrects game 1 so that the bingo is shared between Diego and Carmen
- **THEN** the settlement splits the bingo prize between both and the session totals change accordingly

#### Scenario: Incomplete card
- **WHEN** a card does not have the line complete with the drawn balls
- **THEN** it cannot be chosen as a line winner

#### Scenario: Next game opened
- **WHEN** the next game has been opened
- **THEN** correcting the previous game is no longer offered

### Requirement: Player's marks on the claimed card
When the host reviews a claim, the card SHALL show the numbers the player had marked when calling, together with the balls drawn up to the claim, so the host sees which line or bingo is being called. Marks on numbers that had not been drawn SHALL stand out as wrong, and a short legend SHALL explain the colours. A claim for a card held on paper SHALL show only the drawn balls.

#### Scenario: Wrong line
- **WHEN** Pablo calls line having marked 1, 28, 30, 57 and 60 on the top row, and only 28 and 57 have been drawn
- **THEN** the host sees the top row marked, 28 and 57 as drawn, and 1, 30 and 60 as wrong marks

### Requirement: Unclaimed complete cards
While a game is drawing or paused, the host controller SHALL find every card of the game, digital or on paper, whose open figure is complete with the drawn balls and has no waiting claim. Each SHALL appear in the claims banner with the player, the figure and the card, and the banner SHALL offer to review the claims even when nobody has claimed. Unclaimed cards SHALL not pause automatic drawing, and only the host SHALL see them.

#### Scenario: Paper player with the line
- **WHEN** Carmen's paper card completes the line and nobody has claimed
- **THEN** the host controller shows that Carmen has the line unclaimed on her card and offers to review the claims, while automatic drawing keeps going

### Requirement: Claiming on a player's behalf
The review window SHALL list the unclaimed complete cards under their figure, apart from the claims, each with its card against the drawn balls and a "Claim on their behalf" action. It sends a claim for that card, which then waits like any other claim and counts at the current ball.

#### Scenario: Claiming on a player's behalf
- **WHEN** the host taps "Claim on their behalf" for Carmen's card
- **THEN** Carmen's line claim appears as waiting with its verdict, it is announced like any other claim, and her card is no longer listed as unclaimed

#### Scenario: Digital player claims first
- **WHEN** Diego's digital card completes the line and Diego claims it
- **THEN** his card is listed only as a waiting claim, not as unclaimed

#### Scenario: Line resolved
- **WHEN** the line is resolved
- **THEN** cards with only the line complete are no longer listed, and cards with the bingo complete are

### Requirement: Claim review responds at once
On a current phone, the claim review SHALL be on screen within half a second of tapping "Review", with up to six cards in it. Tapping to reject a claim, claim for a player or resolve a figure SHALL show the control as busy within a fifth of a second, and the review SHALL show the result within half a second of the server's reply. The cards SHALL keep their style, marks and size.

#### Scenario: Opening the review
- **WHEN** the host taps "Review" on a phone with one line claimed and another card complete but not claimed
- **THEN** both cards are on screen within half a second

#### Scenario: Rejecting a claim
- **WHEN** the host rejects one of several waiting claims
- **THEN** the button shows it is busy at once, and the claim leaves the review within half a second of the server's reply

#### Scenario: Resolving a figure
- **WHEN** the host resolves the bingo
- **THEN** the button shows it is busy at once, and the review closes within half a second of the server's reply
