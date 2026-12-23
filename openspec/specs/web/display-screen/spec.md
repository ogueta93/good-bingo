# web/display-screen Specification

## Purpose

Defines what the display (TV) shows in each phase of a game: inviting players during card selection, following the draw, announcing claims and winning cards, and the settlement. The display is read-only and meant to be seen from across a room.

## Requirements

### Requirement: Read-only screen for a room
The display screen SHALL offer no game controls. It SHALL use the whole screen for the game. Its main content SHALL be readable from a few metres away on a 1920×1080 TV: the last ball, the board, the counters and the announcements. The display SHALL keep the role screen's game code, connection status, language selector and the option to leave on that device.

#### Scenario: Nothing to control
- **WHEN** the display shows a game being drawn
- **THEN** it shows no button that changes the game

#### Scenario: Reconnecting
- **WHEN** the display loses its connection during the drawing
- **THEN** it keeps showing the game as it was and says it is reconnecting, and it catches up when the connection is back

### Requirement: Inviting players during card selection
While card selection is open, the display SHALL show:
- the game code in large type;
- a QR code that opens the player join form for the session;
- the players who have joined, with their number of cards, and which of them are resting;
- the card price and the prize pool so far.

The QR code SHALL not be shown once the drawing starts. The display SHALL never show the host code.

#### Scenario: Joining from the TV
- **WHEN** a guest scans the QR code on the TV
- **THEN** their phone opens the player join form with the game code filled in

#### Scenario: New player appears
- **WHEN** Ana joins and takes three cards
- **THEN** the display lists Ana with three cards without reloading

#### Scenario: Drawing starts
- **WHEN** the host starts the drawing
- **THEN** the QR code and the player list give way to the draw

### Requirement: Following the draw on the display
While the game is drawing or paused, the display SHALL show, with the board as the main and largest element on landscape screens:
- the large drum;
- the last ball, large, with its roll entrance;
- above them, a rack with the last six balls before it, the newest first, where the previous ball slides in when a new one is drawn;
- a board of the numbers 1 to 90 with the drawn ones highlighted and the last one set apart;
- how many balls have been drawn out of 90, and the prize pool, centred under the drum;
- the time until the next ball while auto-draw is on;
- an announcement while the game is paused.

#### Scenario: New ball
- **WHEN** the host draws ball 42 after 27
- **THEN** the display shows 42 as the last ball with its entrance, 27 slides into the rack of last balls, 42 is highlighted on the board once it is shown, and the count goes up by one

#### Scenario: Auto-draw countdown
- **WHEN** auto-draw is on with 8 seconds between balls
- **THEN** the display counts down to the next ball

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** the display announces "Game paused" in the centre, and the announcement then moves up to the top bar

### Requirement: Live standings on the display
While the game is drawing or paused, the display SHALL show a live standings widget with as many of the leading players taking part as fit on the screen, and never more than ten. Each row SHALL show only the position, the name and the player's estimated chance of winning the figure followed — line while the line is open, then bingo — as a percentage, with "<1%" for chances below one percent. The widget SHALL name that figure. Rows SHALL go from the highest chance to the lowest and update with each ball once the large ball is shown, never while it is still coming out of the drum. Only paid players with cards SHALL be listed.

#### Scenario: Line resolved
- **WHEN** the line has been resolved
- **THEN** the widget switches to bingo and orders the players by their chance of winning the bingo

#### Scenario: Standings wait for the ball
- **WHEN** a new ball puts Leo ahead of Ana
- **THEN** the widget keeps the old order while the ball comes out of the drum and moves Leo up once the large ball is shown

#### Scenario: Only the leaders fit
- **WHEN** 12 players take part and the screen has room for 5 rows
- **THEN** the widget shows the 5 players most likely to win the figure, without scrolling

#### Scenario: More cards, more chance
- **WHEN** Ana plays six cards and Bea one, and no ball has been drawn
- **THEN** Ana shows about 86% and Bea about 14%

### Requirement: Standings moves
When a player changes position in the live standings, the row SHALL move to its new place with an animation and show for a moment whether it went up or down. When a person prefers reduced motion, rows SHALL change place without moving.

#### Scenario: Standings follow the draw
- **WHEN** a ball takes Ana's best card from 40% to 60% of a line, ahead of Leo at 40%
- **THEN** Ana's row climbs above Leo's with an up marker, and Leo's row moves down with a down marker

### Requirement: Claim announcements on the display
While a claim waits for the host, the display SHALL show a floating announcement naming every player with a waiting claim and the figure, for example "Ana claims line!" or "Ana and Leo claim line!". The announcement SHALL stay until no claim is waiting. When the host has rejected claims and no claim is left waiting, the display SHALL say for a few seconds that those players' claims were not correct.

#### Scenario: Claim waiting
- **WHEN** Ana claims bingo
- **THEN** the display announces that Ana claims bingo until the host resolves or rejects it

#### Scenario: Rejected claim
- **WHEN** the host rejects Ana's claim and no other claim is waiting
- **THEN** the claim announcement disappears, the display says that Ana's bingo was not correct, and then the draw is shown again

### Requirement: Winning cards on the display
When a figure is resolved with winners, the display SHALL show a floating congratulations announcement with:
- the figure;
- every winner named in a single message, with the prize once for everybody on its own line below the names, since it is shared in equal parts: the prize when there is one winner, what each takes when they all take the same, or what each card takes when a player won with several cards;
- the winning cards, each with its winner's name floating just above its top edge, barely over the card, so everybody sees whose card it is. A line card SHALL mark only the numbers of its completed line, as drawn when it was claimed, so other players cannot tell how close the winner is to bingo. A bingo card SHALL mark all its numbers.

The winning cards SHALL be as large as the screen allows, and all of them SHALL be shown, smaller if needed, as long as each card stays at least about 12 characters' width (12rem) wide. The layout SHALL be chosen from the real shape of the cards at each size, since names and frames do not shrink with them, and rows SHALL be balanced, for example 3 and 2 rather than 4 and 1. The title and the names SHALL shrink on short screens so the cards keep their room. The prize SHALL be written larger than the names. The congratulations frame SHALL wrap its content, leaving no empty band below the cards. When they do not fit even then, only the first winning card SHALL be shown, in the neon sign style, so everybody still sees a winning card. The finished game SHALL follow the same rule for each figure, naming how many other winners there are,.

The congratulations SHALL not mention other claims. The congratulations for the line SHALL stay until the host resumes the draw. The congratulations for the bingo SHALL stay for a few seconds and then give way to the finished game, which shows the winning cards. After a correction by the host, the display SHALL show the corrected winners.

#### Scenario: Line won
- **WHEN** the host resolves the line with Ana's card 12 as the winner
- **THEN** the display congratulates Ana for the line and shows card 12 with Ana's name floating over it with only the numbers of its line marked, until the host resumes

#### Scenario: Line card hides the rest
- **WHEN** Ana's line card also has 4 drawn numbers outside the completed line
- **THEN** the display marks only the 5 numbers of the line, in the congratulations and in the finished game

#### Scenario: Several winning cards shrink to fit
- **WHEN** 4 cards win the line on a 1600 by 900 display
- **THEN** the four cards are shown together, smaller, without scrolling

#### Scenario: Too many winning cards
- **WHEN** 12 cards win the line on a 1366 by 768 display
- **THEN** every winner is named in the message and only the first winning card is shown, in the neon sign style, with its winner's name and how many more winners there are

#### Scenario: Many prizes in the finished game
- **WHEN** a game finishes with 12 line and 10 bingo winning cards
- **THEN** the display lists the line prizes as one row for 12 winning cards and the bingo prizes as one row for 10, each with its total

#### Scenario: Two winners
- **WHEN** bingo is resolved with two winning cards
- **THEN** a single congratulations message names both players, and each card shows its player's name over it

#### Scenario: One player wins with two cards
- **WHEN** Ana wins the line with cards 4 and 7 at 0,20 € each
- **THEN** the congratulations name Ana once, show "Prize: 0,40 €" and both cards, each with Ana's name floating over it

#### Scenario: Five winners share the line
- **WHEN** five players win the line with one card each and 0,24 € each
- **THEN** the congratulations show "0,24 € each" once on its own line under the names, and no list of prizes

#### Scenario: Corrected winners
- **WHEN** the host corrects the bingo winners after the game finished
- **THEN** the display shows the corrected winning cards and names without reloading

### Requirement: Settlement on the display
When a game finishes, the display SHALL show its settlement on the payout panel: the prize pool, then a line group and a bingo group listing each winning player with the cards that won it and the total amount, and the host's share, which SHALL be left out when it is zero. A player who won a figure with several cards SHALL get one row with their cards and the sum of their prizes. When the panel does not fit the screen with every winner listed, the figure with most winners SHALL be summed up in one row with the number of winners, the number of cards when there are more cards than winners, and the total, and then the other figure if it still does not fit; a figure is never split card by card. The panel SHALL be drawn whole, with its bulbs evenly spread along each side and nothing cut at the screen edge. It SHALL follow any correction until the next game opens. When the next game opens, the display SHALL return to card selection.

#### Scenario: Game finished
- **WHEN** bingo is resolved and the game finishes
- **THEN** the display shows the winning cards and the payout panel with the line and bingo prizes and the host's share

#### Scenario: One player with two winning cards
- **WHEN** Ana won the bingo with cards 4 and 7 at 4,00 € each
- **THEN** the payout panel shows one bingo row for Ana with cards 4 and 7 and 8,00 €

#### Scenario: Too many winners for the screen
- **WHEN** a game finishes with 6 line winners and 5 bingo winners and the panel would not fit with all of them
- **THEN** the line group shows one row "6 winners" with its total, and the bingo group still lists its five winners

#### Scenario: No share for the host
- **WHEN** the line and bingo percentages add up to 100 %
- **THEN** the payout panel has no Game Master's share row

#### Scenario: Next game
- **WHEN** the host opens the next game
- **THEN** the display shows the game code, the QR code and the players again, and the board is empty

### Requirement: Prize figures before the game
During card selection, the display SHALL show five counters in one row across the full width above the join and players boxes: cards, card price, pool, line prize and bingo prize. The line and bingo prizes SHALL be the amounts a single winner would take from the pool paid so far, and SHALL update with every payment change.

#### Scenario: Prizes on the invitation
- **WHEN** the pool is €4.00 with 20 % for the line and 70 % for the bingo
- **THEN** the display shows the line at €0.80 and the bingo at €2.80 in the same row as the cards, price and pool

### Requirement: Prize figures during the draw
While a game is being drawn, the display SHALL show the line prize and the bingo prize beside the balls and pool counters, in a two-by-two grid that fits the side column without overflowing. Each prize SHALL be the amount a single winner would take from the pool. Once the line has been won, the line counter SHALL show as claimed, wherever it is shown.

#### Scenario: Prizes beside the draw counters
- **WHEN** the pool is €16.00 with 20 % for the line and 70 % for the bingo and a ball is being drawn
- **THEN** the display shows balls, pool, line €3.20 and bingo €11.20 in two rows of two counters

#### Scenario: Line already claimed
- **WHEN** the line has been won and the draw goes on for the bingo
- **THEN** the line counter turns grey with its amount dimmed under a "Claimed" stamp, while the bingo counter stays lit

### Requirement: Payment and rest marks in the player list
In the display's player list before the game, a player who has paid SHALL show a paid icon, and a resting player SHALL show the rest icon, in the same column.

#### Scenario: Paid and resting players
- **WHEN** Marta has paid and Nora is resting
- **THEN** Marta's row ends with the paid icon and Nora's with the rest icon

### Requirement: One marquee per winner
When the display congratulates the winners of a line or bingo, the winning cards of each player SHALL be grouped under a single name tag, framed together. When the prize is paid per card, each marquee that shows more than one card SHALL also show the sum of the prizes of those cards, in large figures at its right end, without taking more height or moving the cards.

#### Scenario: Player with three winning cards
- **WHEN** Ana wins the line with three cards and Leo with one
- **THEN** Ana's three cards share one frame under her name, and Leo's card shows under his

#### Scenario: Prize total on each shown marquee
- **WHEN** the line is paid per card, Ana wins with three cards and Leo with one at €0.60 per card, and both groups fit on the display
- **THEN** Ana's marquee shows €1.80 in large figures at its right end, while Leo's single card and any winner whose cards are not shown have no total

### Requirement: Expelled player announced
When the host removes a player from the session, the display SHALL announce that the player was expelled for a few seconds.

#### Scenario: Host expels a player
- **WHEN** the host removes Ana
- **THEN** the display shows "Expelled from the game: Ana", and it disappears after a few seconds

### Requirement: Boards mark a ball once it is shown
The boards of numbers on the TV, the host controller and the player SHALL mark a new ball only once it has come out of the drum and is shown large with its number, not when it is announced. A board opened later SHALL show every ball already drawn at once.

#### Scenario: New ball
- **WHEN** the host draws 84 and the drum animation starts on the TV
- **THEN** 84 is not lit on the board until the large 84 ball is shown, and then it lights up

### Requirement: Ball beside the drum on the TV
On the shared screen, the last ball SHALL be shown to the left of the drum, with the drum on the right. The drum and its draw animation SHALL be mirrored, so a drawn ball leaves the drum towards the left and the large ball rolls in from the right, while the drum's sign stays readable.

#### Scenario: Ball drawn on the TV
- **WHEN** the host draws 37 while the shared screen shows the game
- **THEN** the ball leaves the drum towards the left and 37 rolls in to the left of the drum

### Requirement: A display that never scrolls
The display SHALL be laid out as a live broadcast: in every state (invitation, draw and finished game) its content SHALL fit the screen without scrolling. When a list does not fit, the display SHALL show only its first entries and, where it matters, how many more there are.

#### Scenario: Many players joining
- **WHEN** 40 players have joined and only 24 fit on the invitation
- **THEN** the display shows the first 23 players and says that 17 more have joined, without scrolling

#### Scenario: Small screen
- **WHEN** the display is a 1366 × 768 screen during the draw
- **THEN** the board, the drum, the last ball, the counters and the standings all fit without scrolling

### Requirement: Floating announcements on the display
Announcements on the display SHALL float in the centre of the screen above the draw, one at a time, with this priority:
1. waiting claims;
2. a claim the host has just rejected;
3. the game being paused.

The congratulations for the winners of a figure are not part of that list: nothing SHALL cut them short. A claim or a rejection arriving while they are on screen SHALL be shown straight away at the top bar, small, above the congratulations, and stay there when the congratulations end; the pause SHALL only be announced once they end; a new ball SHALL not end them; and when the bingo is won while the line is still being celebrated, the bingo congratulations SHALL wait for the line ones to end.

A message about several players SHALL name all of them in a single sentence that grows with each name, and the announcement SHALL fit the screen.

A claim, rejection or pause announcement SHALL appear in the centre and, after a couple of seconds, glide smoothly up to the height of the top bar while shrinking, never rising so high that a message of several lines is cut at the top of the screen, and the dimming behind it SHALL clear, so the board stays visible while the message remains. With reduced motion it SHALL appear there directly. The congratulations SHALL stay in the centre until they go away: four and a half seconds for the line and eight seconds for the bingo, as long as their winning sounds. They SHALL then fade out smoothly instead of vanishing at once.

Winning is the high point of the game, so the congratulations SHALL be a spectacle in the app's neon pixel style: a flash, slowly turning light rays, a rain of spinning pixel coins, a burst of stars, a giant "LINE!" or "BINGO!" that flickers on inside a frame of chasing bulbs, and then the winners, their prize and their winning cards appearing one after another. The congratulations SHALL use the whole screen with a see-through frame over a dark backdrop, so the effects stay visible behind the winners and the cards, and the "LINE!" or "BINGO!" sign SHALL be translucent too so the effects show through it while the draw behind is dimmed. With reduced motion it SHALL be shown still, without the rays, the coins and the stars.

When a figure is won, only the congratulations SHALL be shown, without mentioning the claims left out. Claims the host rejects SHALL only be announced when no claim is left waiting, all together, so that rejected players are only mentioned when there is no winner.

#### Scenario: Long claim message docked
- **WHEN** five players have claimed the line and the message takes two lines
- **THEN** the docked announcement shows both lines whole, just below the top edge of the screen

#### Scenario: Line won with manual drawing
- **WHEN** the host awards the line to Ana and keeps drawing by hand
- **THEN** the display celebrates Ana's line with the light rays, the coin rain and the giant "LINE!", her prize and her card, for four and a half seconds even if the next ball is drawn meanwhile

#### Scenario: Bingo claimed during the line congratulations
- **WHEN** Leo claims bingo two seconds into the congratulations for Ana's line
- **THEN** "Leo claims bingo!" appears at the top bar while Ana's congratulations go on until their four and a half seconds are over

#### Scenario: Bingo won during the line congratulations
- **WHEN** the host awards Leo the bingo while Ana's line is still being celebrated
- **THEN** Ana's congratulations end at their time and then the bingo congratulations for Leo begin

#### Scenario: Claim moves out of the way
- **WHEN** Ana claims line and the TV shows "Ana claims line!" in the centre
- **THEN** after a couple of seconds the message moves up to the top bar, smaller, and the whole board can be seen again

#### Scenario: Two players claim the line
- **WHEN** Ana claims line and Leo claims line before the host resolves
- **THEN** a single floating announcement says "Ana and Leo claim line!"

#### Scenario: Claim followed by the result
- **WHEN** the host resolves the line with Ana's claim
- **THEN** the claim announcement gives way to the congratulations for Ana

#### Scenario: One wrong claim among three
- **WHEN** Ana, Leo and Mia claim line, Mia's claim is not correct, and the host resolves the line with Ana and Leo
- **THEN** the display congratulates Ana and Leo and does not mention Mia

#### Scenario: Discarding while others wait
- **WHEN** Ana, Leo and Mia claim line and the host discards Mia's claim first
- **THEN** the announcement now says that Ana and Leo claim line, without mentioning Mia

#### Scenario: Every claim was wrong
- **WHEN** Ana and Leo claim line and the host discards both claims, one after the other
- **THEN** once no claim is waiting, the display says that the line of Ana and Leo is not correct

### Requirement: Aligned card counts in the invitation
The display's player list during card selection SHALL keep each player's card icon in the same column whatever the length of the card count label. When a column is too narrow for the name and the count on one line, the count SHALL go under the name, still aligned.

#### Scenario: One and zero cards
- **WHEN** one player has "1 card" and the next has "0 cards"
- **THEN** both card icons start at the same horizontal position

### Requirement: Extra pot on the display
When the host changes the extra pot, the display SHALL announce the new amount as a floating announcement. The display's prize table SHALL show, after the host share, a row with the amount going to the next game's extra pot when it is above zero. When the prize is paid per card with rounding, the celebration SHALL show no per-card amount, and every shown marquee SHALL show its total, single cards included.

#### Scenario: Extra pot announced on the display
- **WHEN** the host sets the extra pot to 1.50 €
- **THEN** the display shows "Extra pot for this game: 1.50 €" for a few seconds

#### Scenario: Extra pot removed
- **WHEN** the host sets the extra pot to zero
- **THEN** the display announces that this game has no extra pot and the pool loses its extra label

#### Scenario: Carried over in the prize table
- **WHEN** a game finishes with 0.14 € carried over
- **THEN** the prize table ends with a row saying 0.14 € goes to the next game's extra pot

### Requirement: Aborted game announced
When the host aborts a game, the display SHALL show a banner for a few seconds saying the game was cancelled and goes back to card selection, and then show the card selection invitation.

#### Scenario: Game aborted
- **WHEN** the host aborts game 2
- **THEN** the display shows "Game 2 cancelled: back to choosing cards", which disappears after a few seconds over the card selection invitation

### Requirement: Legible display on every screen
On the TV, the prize table and the winners' names SHALL use text that grows with the screen and reads from across the room, and player names SHALL never break letter by letter; a name that does not fit SHALL be shortened with an ellipsis. On screens around 1024×768 the board and the standings SHALL share the width in balance.

#### Scenario: Prize table on a TV
- **WHEN** the game finishes on a 1920×1080 TV
- **THEN** the prize table text is as large as the other headings of the results and no card owner name is cut mid-word

#### Scenario: Board and standings on a small TV
- **WHEN** the game is drawing on a 1024×600 landscape screen
- **THEN** the board, the standings and the prizes are all visible without scrolling

### Requirement: Minimum screen for TV mode
TV mode SHALL need a landscape screen of at least 1024×600 CSS pixels. On a smaller or portrait screen it SHALL cover the display with a notice that states the minimum size and offers to go fullscreen (when the browser allows it) and to leave TV mode, which asks for the usual confirmation. The notice SHALL disappear by itself as soon as the screen meets the minimum (turning the device, enlarging the window or going fullscreen), without leaving the session.

#### Scenario: Phone in landscape
- **WHEN** a device of 740×360 opens TV mode
- **THEN** a notice covers the display stating that TV mode needs at least 1024×600, with buttons to go fullscreen and to leave TV mode

#### Scenario: Portrait screen
- **WHEN** the display is a 768×1024 portrait screen
- **THEN** the notice covers the display

#### Scenario: Window enlarged
- **WHEN** the notice is shown and the window grows to 1280×720
- **THEN** the notice disappears and the display shows the game, still connected

#### Scenario: Leaving TV mode from the notice
- **WHEN** the user presses the leave button of the notice
- **THEN** the usual leave confirmation opens

### Requirement: Statistics alternate with the player list
While card selection is open and at least one game of the session has finished, the box that lists the players SHALL alternate every 10 seconds with a session statistics box, starting with the player list. Before the first game finishes, the player list SHALL stay without alternating. With reduced motion, the boxes SHALL switch without animation.

#### Scenario: Second game card selection
- **WHEN** the first game has finished and the host opens the next game
- **THEN** the display shows the player list, after 10 seconds the statistics box, and after 10 more seconds the player list again

#### Scenario: First game
- **WHEN** card selection is open for the first game of the session
- **THEN** the display shows only the player list

### Requirement: Session statistics on the display
The statistics box SHALL show the games played and the total paid in prizes; a podium of up to 3 players who won the most money with their amounts, leaving out players who won nothing; the fastest and the slowest game with their numbers and the balls needed for the bingo; the player with the most lines and the player with the most bingos; and the 5 most and 5 least drawn numbers as balls with how many times. It SHALL never show the host's share.

#### Scenario: Statistics after two games
- **WHEN** two games have finished and the statistics box is shown
- **THEN** it shows 2 games, the total paid in prizes, the podium, the fastest and slowest games, the line and bingo leaders, and the 5 most and 5 least drawn numbers

#### Scenario: Only one winner so far
- **WHEN** only Carmen has won money in the session
- **THEN** the podium shows only Carmen
