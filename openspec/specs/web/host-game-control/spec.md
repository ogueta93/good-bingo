# web/host-game-control Specification

## Purpose

Defines how the host runs each game of a session from the host controller: settings before drawing, the drawing itself, automatic drawing, moving to the next game and closing the session, plus what the host sees of the game while doing it.

## Requirements

### Requirement: Controls follow the game phase
The host controller SHALL offer only the game controls that the current phase allows, and SHALL show the phase.

| Phase | Available game controls |
| --- | --- |
| Card selection | change prices and percentages, add series, start drawing, close the session |
| Drawing | draw a ball, pause, automatic drawing |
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
While card selection is open, the host SHALL be able to change the card price in euros and the line and bingo percentages for the upcoming game, and add more series of cards to the session. The settings form SHALL show the current values, the share left for the host, and reject percentages that add up to more than 100 before sending.

#### Scenario: New price for the next game
- **WHEN** the host changes the price from 1.00 € to 1.50 € during card selection
- **THEN** every device shows 1.50 € as the card price

#### Scenario: More series
- **WHEN** the host adds 2 series during card selection
- **THEN** 12 more cards become available to players

#### Scenario: Percentages above 100
- **WHEN** the host enters line 40% and bingo 70%
- **THEN** nothing is sent and the form explains that the percentages add up to more than 100

### Requirement: Drawing balls
During the drawing, the host SHALL be able to draw the next ball with one tap. The host controller SHALL show the last ball drawn, how many balls have been drawn, a board of the numbers 1 to 90 with the drawn ones highlighted, and the prize pool. When the drum is empty it SHALL say so and stop offering to draw.

#### Scenario: Next ball
- **WHEN** the host taps draw and the server draws 27
- **THEN** 27 appears as the last ball and is highlighted on the board

#### Scenario: Empty drum
- **WHEN** all 90 balls have been drawn
- **THEN** the host controller shows that the drum is empty and offers pausing to resolve the bingo instead of drawing

### Requirement: Pausing and resuming
During the drawing, the host SHALL be able to pause and resume the game at any time. Pausing SHALL be reachable with one tap from the drawing controls.

#### Scenario: Host pauses
- **WHEN** the host pauses the game
- **THEN** every device shows the game as paused and drawing is no longer offered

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

### Requirement: Progress and probabilities
During the drawing and while paused, the host controller SHALL list the players taking part with their line and bingo progress and, when available, their win probabilities, ordered from the closest to winning.

#### Scenario: Player close to bingo
- **WHEN** Diego has 14 of 15 numbers of a card drawn
- **THEN** Diego appears first with his bingo progress and his bingo probability

### Requirement: Results
When a game finishes, the host controller SHALL show its settlement: the prize pool, each winning card with its player, figure and amount, and the host's share. It SHALL also show the session totals: games played, total pools and prizes, the host's total share, and each player's spending, winnings and net balance, including players who left.

#### Scenario: Line and bingo paid
- **WHEN** a game with a 20.00 € pool finishes with a line for Diego and a bingo for Carmen
- **THEN** the host controller shows Diego's line prize, Carmen's bingo prize and the host's share, all adding up to 20.00 €

#### Scenario: Session balance
- **WHEN** the host opens the session totals after three games
- **THEN** each player shows what they spent, what they won and their net balance

### Requirement: Next game and closing
After a game finishes, the host SHALL be able to open the next game. While no game is drawing or paused, the host SHALL be able to close the session after confirming it. Closing SHALL warn that it cannot be undone. Once the session is closed, the host controller SHALL show it as closed and offer no game controls.

#### Scenario: Next game
- **WHEN** the host opens the next game after game 1 finishes
- **THEN** game 2 starts in card selection and players keep their cards

#### Scenario: Closing confirmed
- **WHEN** the host confirms closing the session
- **THEN** every device shows the session as closed and the host controller offers no game controls

#### Scenario: Closing cancelled
- **WHEN** the host cancels the closing confirmation
- **THEN** the session stays open
