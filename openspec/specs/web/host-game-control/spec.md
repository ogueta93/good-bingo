# web/host-game-control Specification

## Purpose

Defines how the host runs each game of a session from the host controller: settings before drawing, the drawing itself, automatic drawing, moving to the next game and closing the session, plus what the host sees of the game while doing it.

## Requirements

### Requirement: Controls follow the game phase
The host controller SHALL offer only the game controls that the current phase allows, and SHALL show the phase.

| Phase | Available game controls |
| --- | --- |
| Card selection | change prices and percentages, add series, start drawing, close the session |
| Drawing | draw a ball, automatic drawing, pause only while automatic drawing is on |
| Paused | resume, automatic drawing |
| Finished | open the next game, close the session |

#### Scenario: Card selection
- **WHEN** the host controller shows a game in card selection
- **THEN** it offers the settings, adding series, starting the drawing and closing the session, and does not offer drawing a ball

#### Scenario: Paused game
- **WHEN** the game is paused
- **THEN** the host controller offers resuming and does not offer drawing a ball

### Requirement: Rejected host commands
A host command that the server rejects SHALL leave the screen as it was and show the translated error next to the control that sent it. While a command is waiting for its reply, its control SHALL show that it is busy and SHALL NOT send it again.

#### Scenario: Rejected command
- **WHEN** the host starts the drawing and the server rejects it because no cards were sold
- **THEN** the host controller shows the translated "no cards sold" message and the game stays in card selection

#### Scenario: Double tap
- **WHEN** the host taps draw twice before the first reply arrives
- **THEN** only one ball is requested

### Requirement: Settings before drawing
While card selection is open, the host SHALL be able to change the card price in euros and the line percentage and the Game Master's percentage for the upcoming game, with bingo taking the rest of the pool, and add more series of cards to the session. The settings form SHALL show the current values, the bingo percentage that results, and reject a line and Game Master that add up to more than 100 before sending. The form SHALL open in a dialog over the game box from a cyan "Settings" button with a gear icon, sharing the row of the "Start drawing" button; the dialog SHALL keep Close and Save settings always visible at the bottom, close itself once the settings are saved, and confirm added series inside the dialog.

#### Scenario: Opening the settings
- **WHEN** the host taps "Settings" beside "Start drawing" during card selection
- **THEN** the settings dialog opens over the page with the current values

#### Scenario: New price for the next game
- **WHEN** the host changes the price from 1.00 € to 1.50 € during card selection
- **THEN** every device shows 1.50 € as the card price

#### Scenario: More series
- **WHEN** the host adds 2 series during card selection
- **THEN** 12 more cards become available to players

#### Scenario: Percentages above 100
- **WHEN** the host enters line 40% and Game Master 70%
- **THEN** nothing is sent and the form explains that the line and the Game Master add up to more than 100

### Requirement: Drawing balls
During the drawing, the host SHALL be able to draw the next ball with one tap. The host controller SHALL show the last ball drawn, how many balls have been drawn, a board of the numbers 1 to 90 with the drawn ones highlighted, and the prize pool. When the drum is empty it SHALL say so and stop offering to draw. While a claim is waiting, it SHALL not offer to draw and SHALL say that the claims must be reviewed first. Next to the drum, the controls and the automatic ball settings SHALL be centred vertically.

#### Scenario: Next ball
- **WHEN** the host taps draw and the server draws 27
- **THEN** 27 appears as the last ball and is highlighted on the board

#### Scenario: Claim waiting
- **WHEN** Diego's line claim is waiting with manual drawing
- **THEN** the draw button is gone and the controls say to review the pending claims before drawing another ball

#### Scenario: Empty drum
- **WHEN** all 90 balls have been drawn
- **THEN** the host controller shows that the drum is empty and offers resolving the bingo instead of drawing

### Requirement: Pausing and resuming
While automatic drawing is on, the host SHALL be able to pause the game at any time with one tap from the game controls, and to resume it. With manual drawing the host controller SHALL NOT offer pausing. Switching automatic drawing off while the game is paused SHALL resume the game for manual drawing.

#### Scenario: Host pauses
- **WHEN** the host pauses the game
- **THEN** every device shows the game as paused and drawing is no longer offered

#### Scenario: Manual drawing
- **WHEN** automatic drawing is off during the drawing
- **THEN** the game controls offer drawing a ball and automatic drawing, but not pausing

#### Scenario: Automatic drawing switched off while paused
- **WHEN** a claim paused automatic drawing and the host switches automatic drawing off
- **THEN** the game resumes and the host draws the next balls by hand

### Requirement: Automatic drawing
During the drawing, the host SHALL be able to switch automatic drawing on with an interval from 3 to 60 seconds, change the interval, and switch it off. While it is on, the host controller SHALL show a countdown to the next ball. Pausing SHALL suspend the countdown, and resuming SHALL restart it with the full interval.

#### Scenario: Auto-draw every 8 seconds
- **WHEN** the host switches automatic drawing on with 8 seconds
- **THEN** the host controller counts down from 8 to the next ball and a ball is drawn when it reaches zero

#### Scenario: Interval out of range
- **WHEN** the host enters an interval of 2 seconds
- **THEN** nothing is sent and the form explains that the interval must be between 3 and 60 seconds

#### Scenario: Auto-draw off
- **WHEN** the host switches automatic drawing off
- **THEN** the countdown disappears and balls are drawn only when the host taps draw

### Requirement: Results
When a game finishes, the host controller SHALL show its settlement: the prize pool, then a line group and a bingo group listing each winning player with the cards that won it and the total amount, and the host's share, which SHALL be left out when it is zero. A player who won a figure with several cards SHALL get one row with their cards and the sum of their prizes. It SHALL also show the session totals: games played, total pools and prizes, the host's total share, and each player's spending, winnings and net balance, including players who left.

#### Scenario: Line and bingo paid
- **WHEN** a game with a 20.00 € pool finishes with a line for Diego and a bingo for Carmen
- **THEN** the host controller shows Diego's line prize, Carmen's bingo prize and the host's share, all adding up to 20.00 €

#### Scenario: One player with two winning cards
- **WHEN** Diego won the line with cards 4 and 7 at 1.00 € each
- **THEN** the host controller shows one line row for Diego with cards 4 and 7 and 2.00 €

#### Scenario: Session balance
- **WHEN** the host opens the session totals after three games
- **THEN** each player shows what they spent, what they won and their net balance

### Requirement: Next game and closing
After a game finishes, the host SHALL be able to open the next game. While no game is drawing or paused, the host SHALL be offered two ways to end the session, each after confirming it:
- **Close session**: closes the session for good, with no awards gala;
- **Awards gala**: closes the session and starts the awards gala on the TV. It SHALL be offered only when at least one game has finished, and SHALL stand out as the festive choice.

Both confirmations SHALL warn that closing cannot be undone, and the gala one SHALL say that the gala will start on the TV. Once the session is closed, the host controller SHALL show it as closed and offer no game controls.

#### Scenario: Next game
- **WHEN** the host opens the next game after game 1 finishes
- **THEN** game 2 starts in card selection and players keep their cards

#### Scenario: Closing confirmed
- **WHEN** the host confirms closing the session
- **THEN** every device shows the session as closed, no gala plays and the host controller offers no game controls

#### Scenario: Closing with the gala
- **WHEN** the host confirms closing with the awards gala after two finished games
- **THEN** the session is closed and the TV starts the awards gala

#### Scenario: No gala before a finished game
- **WHEN** the host is in card selection of the first game
- **THEN** only the plain close is offered

#### Scenario: Closing cancelled
- **WHEN** the host cancels the closing confirmation
- **THEN** the session stays open

### Requirement: Prize figures in the host's game box
During card selection, the host's game box SHALL show the line prize and the bingo prize, for a single winner, next to the cards and pool counters, updated with every payment change. The four figures SHALL share one row in a stat strip like the player's, on every screen width: on narrow phones the amounts shrink to fit their column and drop their icons rather than wrap onto a second row.

#### Scenario: Paying changes the prizes
- **WHEN** the host marks a player with two cards at €1.00 as paid, with 20 % for the line
- **THEN** the line prize goes up by €0.40 at once

#### Scenario: Narrow phone
- **WHEN** the host controller is opened on a phone 320 px wide during card selection
- **THEN** cards, pool, line and bingo are shown side by side in one row

### Requirement: Changing the currency
While card selection is open, the settings form SHALL let the host change the session's currency, with the same control as the create form. After saving, every device SHALL show amounts, symbols and money icons in the new currency.

#### Scenario: From euro to pound
- **WHEN** the host chooses £ and saves the settings during card selection
- **THEN** the price, the pool and the coin and bag icons show the pound sign on every device

### Requirement: Compact host game box
The host's game box SHALL give most of its space to the drum or board view, and group the draw, pause and resume buttons with the automatic drawing controls in one controls block, without a separate box for automatic drawing: below the view on narrow screens and in a column beside it on wide screens. Automatic drawing SHALL take one row for its state, off or the countdown to the next ball, and one row for the seconds between balls and its buttons. While a game is drawing, paused or finished, the box title SHALL be the phase and the title row SHALL offer the same drum and board switch as the player plus a third view, the standings, remembered on the device, and the board SHALL no longer have its own box. The standings view SHALL be the TV's live standings widget, with the same podium badges, pixel percentages and moves, updating only once the ball is shown; players never get this view. When the game finishes, the controls block SHALL say so and hold the see results and next game buttons, in the same place as the draw buttons.

#### Scenario: Switching to the board
- **WHEN** the host taps the board button in the game box during the drawing
- **THEN** the drum and ball are replaced by the board with the drawn numbers lit, and the draw buttons stay below it

#### Scenario: Switching to the standings
- **WHEN** the host taps the standings button in the game box during the line
- **THEN** the drum is replaced by the live standings of the line, as on the TV, ranked by the chance of winning the line, and the draw buttons stay beside or below it

#### Scenario: Game finished
- **WHEN** the bingo is resolved and the game finishes
- **THEN** the controls block beside or below the view says the game has finished and offers see results and next game

#### Scenario: Automatic drawing in the game box
- **WHEN** the host opens the game tab during the drawing
- **THEN** the automatic drawing controls appear inside the game box, in the controls block with the draw and pause or resume buttons

### Requirement: Pool and balls always visible for the host
While a game is drawing, paused or finished, the host and player screens SHALL show the game number, the prize pool, the drawn balls out of 90, the line prize and the bingo prize, each with its icon, in a strip fixed at the top, on every tab, instead of inside the game box. On narrow screens the strip SHALL keep to one line by showing icons without their labels, and once the line has been won its prize SHALL show dimmed and struck through.

#### Scenario: Players tab during the drawing
- **WHEN** the host opens the players tab during the drawing
- **THEN** the strip at the top still shows the pool, the balls drawn and the line and bingo prizes

### Requirement: Payments in the game box
During card selection the host's game box SHALL list every player beside the cards counter, connected first, with their number of cards, the amount they owe and a button to mark them as paid, green with a coin, which turns into a gold "Paid" button with a check that undoes the payment. Resting players show they are resting and players without cards have no button. "Start drawing" SHALL stay disabled, with a hint, until at least one player is marked as paid. Players SHALL be shown in two columns when the box is wide enough, and a row too narrow for one line SHALL put the name above the rest. "Start drawing" and "Settings" SHALL stay fixed at the bottom of the game box, always visible above the tab bar while the list scrolls. A paid player's page SHALL say that the payment must be undone to change their cards and SHALL not offer card changes or resting.

#### Scenario: Marking a payment
- **WHEN** the host taps "Mark paid" on Lucía's row
- **THEN** the row shows "Paid" and "Start drawing" becomes available

#### Scenario: Undoing a payment
- **WHEN** the host taps "Paid" on Lucía's row
- **THEN** Lucía is unpaid again and her cards can be changed

### Requirement: Pool from payments
During card selection every place that shows the pool SHALL show only the money marked as paid: the paid players' cards times the card price. The host's game box and the player's card selection SHALL show the pool beside the cards counter, and the display's invitation SHALL show the same amount. Marking or undoing a payment SHALL update the pool at once on every device.

#### Scenario: Payment raises the pool
- **WHEN** the host marks Lucía, who holds 2 cards at 1.00 €, as paid
- **THEN** the pool shown by the host, every player and the display grows by 2.00 € at once

### Requirement: Last ball beside the standings
While the host shows the live standings in the game box, the box header SHALL show the last ball drawn, rolling in like on a player's collapsed game box.

#### Scenario: New ball during standings
- **WHEN** a ball is drawn while the host shows the standings
- **THEN** the new ball rolls in beside the view switch

### Requirement: Rounding and extra pot settings
The host's settings SHALL offer the rounding option and, during card selection, a field to set the extra pot of the coming game. While the extra pot is above zero, the pool counter SHALL carry a "+ amount extra" label instead of a separate box, on the host, player and display screens, until the drawing starts and it joins the pool. The line and bingo prize figures SHALL include the extra pot and SHALL be rounded down to 5 cents when rounding is on.

#### Scenario: Extra pot label
- **WHEN** 8.00 € has been paid and the extra pot is 1.50 €
- **THEN** the pool counter shows 8.00 € with a "+1.50 € extra" label, and with 20 % and 70 % the line and bingo figures show 1.90 € and 6.65 €

#### Scenario: No extra pot
- **WHEN** the extra pot is zero
- **THEN** the pool counter shows no extra label

### Requirement: Aborting the game
While a game is drawing or paused, the host's game box SHALL offer an "Abort game" button, styled as a danger action. It SHALL ask for confirmation, explaining that the game goes back to card selection, that players keep their cards and payments and that any prize won in it is cancelled. After the abort, the host's game box SHALL show card selection for the same game number.

#### Scenario: Aborting after confirming
- **WHEN** the host taps "Abort game" during game 2 and confirms
- **THEN** the game box shows card selection for game 2 with the paid players still marked as paid

#### Scenario: Abort cancelled
- **WHEN** the host taps "Abort game" and cancels the confirmation
- **THEN** the game keeps drawing

### Requirement: Host game box on short screens
On short landscape screens, the host's game box SHALL show the drum or board view and the controls block side by side, sized so that the draw, pause or resume, automatic drawing and abort controls are visible without scrolling. In portrait, the view SHALL not leave large empty areas above and below the drum, and the draw ball button SHALL stay above the bottom tab bar. During card selection, the bar with the start drawing and settings buttons SHALL stop being fixed on short landscape screens, so it never covers the payments list or the prize strip.

#### Scenario: Drawing on a phone held sideways
- **WHEN** the host follows the draw on a 740×360 phone in landscape
- **THEN** the drum and the controls sit side by side and draw ball is visible without scrolling

#### Scenario: Drawing on a portrait phone
- **WHEN** the host follows the draw on a 360×740 phone
- **THEN** draw ball sits right below the drum and above the tab bar

#### Scenario: Card selection on a phone held sideways
- **WHEN** the host marks payments on an 844×390 phone in landscape
- **THEN** the start drawing bar scrolls with the page and does not cover the payments list

### Requirement: Game highlights for the host
The host results SHALL show, besides the session totals, the biggest pool and the average pool per game, the fastest and the slowest game with their ball counts, and the average balls needed for the line and for the bingo.

#### Scenario: Game highlights
- **WHEN** the host opens the results after three games needing 48, 61 and 50 balls for the bingo
- **THEN** the results show game 1 as the fastest with 48 balls, game 2 as the slowest with 61 balls and the average balls for the bingo

### Requirement: Rankings for the host
The host results SHALL show the player ranking by amount won with each player's games, cards, spending, winnings, net balance, lines and bingos, including players who left; the 5 cards with the most prizes with their lines, bingos and amount won; and the 5 most and the 5 least drawn numbers with how many times.

#### Scenario: Player ranking
- **WHEN** the host opens the results after three games
- **THEN** the players are listed by amount won, each with games, cards, spent, won, net balance, lines and bingos

#### Scenario: Cards and numbers
- **WHEN** the host opens the results after some games
- **THEN** the results list the 5 cards with the most prizes and the 5 most and 5 least drawn numbers with their counts

### Requirement: Settings open with current values
The settings dialog SHALL show the session's current values every time it opens, including changes made from another host controller, and SHALL NOT keep edits the host did not save.

#### Scenario: Two host controllers
- **WHEN** one host controller changes the price to 2.00 and another then opens the settings
- **THEN** the second one shows 2.00

### Requirement: Switch for the players' game box
The title row of the host's game box SHALL offer, in every phase until the session is closed, an icon button that turns the game box of all the players, with the drum and the board, on or off. It SHALL show whether the box is on, have an accessible name that says what it controls, and confirm each change with a short notice. It SHALL follow changes made from another host controller. It SHALL NOT change what the host and the display see.

#### Scenario: Turning it off during a game
- **WHEN** the host taps the switch while a game is drawing
- **THEN** the game box disappears from every player's phone, a notice confirms it to the host, and the host still sees the drum

#### Scenario: Turning it off before the game
- **WHEN** the host taps the switch during card selection and then starts the drawing
- **THEN** players follow the game without the game box from the first ball

#### Scenario: Two host controllers
- **WHEN** one host controller turns the box off
- **THEN** the switch of the other one shows it as off

### Requirement: Host title row on narrow phones
The title row of the host's game box SHALL fit all its controls without horizontal scrolling on phones from 320 px wide, in every phase.

#### Scenario: Narrow phone
- **WHEN** the host shows the standings during a game on a phone 320 px wide
- **THEN** the switch, the view buttons and the abort button can all be tapped without horizontal scrolling
