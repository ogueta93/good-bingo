## ADDED Requirements

### Requirement: Interval counted from the shown ball
The automatic drawing interval SHALL start when the last ball is shown on every screen — the large ball on the display, the ball result on the host's and players' devices — not when it is drawn. The time from drawing a ball until screens show it SHALL be one constant shared by the server and the web app. When automatic drawing is turned on right after a manual ball, the first interval SHALL also start when that ball is shown.

#### Scenario: Five seconds between shown balls
- **WHEN** automatic drawing runs every 5 seconds
- **THEN** each ball is drawn 5 seconds after the previous one appeared on the screens, and every screen's countdown reaches zero at that moment

#### Scenario: Turned on after a manual ball
- **WHEN** the host draws 12 by hand and turns automatic drawing on every 5 seconds while 12 is still rolling in
- **THEN** the next ball is drawn 5 seconds after 12 is shown

### Requirement: Automatic drawing waits for the claims
While a claim is waiting for review, automatic drawing SHALL draw no ball, even if the game was resumed; it SHALL go on once no claim is waiting.

#### Scenario: Resumed with a claim waiting
- **WHEN** a claim paused the game during automatic drawing and the host resumes without reviewing it
- **THEN** no ball is drawn until the claim is resolved or discarded

### Requirement: Switching off automatic drawing resumes the game
Because the game is only paused while automatic drawing is on, switching automatic drawing off while the game is paused SHALL resume the game in the same step, and every device SHALL be told both.

#### Scenario: Off during a review
- **WHEN** a claim paused the game during automatic drawing and the host switches automatic drawing off
- **THEN** automatic drawing is off, the game is drawing again and the host can draw the next ball by hand
