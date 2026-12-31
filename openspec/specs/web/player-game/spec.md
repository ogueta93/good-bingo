# web/player-game Specification

## Purpose

Defines how a player follows and plays a game on the player screen: the draw, manual marking across their cards, line and bingo claims with their outcomes, and the results of each game.

## Requirements

### Requirement: Following the draw
While the game is drawing or paused, the player screen SHALL show how many balls have been drawn out of 90 and the prize pool. Unless the host has turned the players' game box off, it SHALL also show:
- the game phase;
- the last ball drawn;
- a board of the numbers 1 to 90 with the drawn ones highlighted.

A newly drawn ball SHALL reach the player screen without the player doing anything. While the game is paused, the screen SHALL say that the host is reviewing.

#### Scenario: New ball
- **WHEN** the host draws ball 42 with the players' game box on
- **THEN** every player screen shows 42 as the last ball, the drawn count goes up by one and 42 is highlighted on the board

#### Scenario: Paused game
- **WHEN** the host pauses the game
- **THEN** the player screen says the game is paused while the host reviews claims

#### Scenario: Not taking part
- **WHEN** the drawing starts and the player holds no cards or is resting
- **THEN** the player screen follows the draw and says the player is not taking part in this game

### Requirement: Manual marking across cards
While the game is drawing or paused, the player SHALL mark numbers by tapping them on any of their digital cards, whether or not they have been drawn. Tapping a number SHALL mark it on every digital card of the player that contains it. Tapping a marked number SHALL unmark it on every one of those cards. A card whose claim waits for the Game Master SHALL NOT respond to taps and SHALL be left out when a number is marked or unmarked on the player's other cards. The screen SHALL NOT mark any number by itself and SHALL NOT point out drawn numbers that are still unmarked or marked numbers that have not been drawn.

#### Scenario: Shared number
- **WHEN** ball 23 has been drawn and the player taps 23 on one card, and two of their four cards contain 23
- **THEN** 23 is marked on both cards that contain it

#### Scenario: Unmarking
- **WHEN** the player taps a marked 23
- **THEN** 23 is unmarked on every card that contains it

#### Scenario: Undrawn number
- **WHEN** the player taps 61 and 61 has not been drawn
- **THEN** 61 is marked like any other number, without any warning

#### Scenario: Paper card
- **WHEN** the player looks at a card held on paper during the drawing
- **THEN** its numbers cannot be marked and the card says that the host follows it

#### Scenario: Marks survive a reload
- **WHEN** the player reloads the page during the drawing
- **THEN** their cards show the same marks as before

#### Scenario: Card under review
- **WHEN** card 12 has a line claim waiting for the Game Master and the player taps 23, which is on cards 12 and 30
- **THEN** 23 is marked on card 30 only, and tapping a number on card 12 does nothing

### Requirement: Claiming line and bingo
While the game is drawing or paused, the player screen SHALL offer a claim for each digital card whose marks complete a figure that can be claimed:
- "Line" while the line is open and the card's marks cover a full row;
- "Bingo" once the line is resolved and the card's marks cover all 15 numbers.

The offer SHALL depend only on the player's marks, not on the drawn balls, and hide while that card's claim for the figure waits for the host. The claim button SHALL sit in the header of the card itself, in place of the numbers to go. Above the tab bar, a single floating button SHALL name the figure and a card and, when tapped, SHALL open the game tab showing that card, without claiming; when several cards can claim, it SHALL also show the position of that card among them, such as 1/3, and each tap SHALL move on to the next card. A claim SHALL be sent for the card and figure tapped, and its control SHALL show that it is busy until the reply arrives.

#### Scenario: Claiming line
- **WHEN** the player's marks complete a row on card 12 and they tap the line button on card 12
- **THEN** a line claim is sent for card 12, the button hides, and the card shows the claim as waiting for the host

#### Scenario: Line already resolved
- **WHEN** the host has resolved the line
- **THEN** no line button appears, and the bingo button appears for a card whose 15 numbers are marked

#### Scenario: No hint
- **WHEN** a card has a full row drawn but not marked
- **THEN** no claim button appears for it

#### Scenario: Wrong marks still show the button
- **WHEN** the player marks a full row on a card, one of whose numbers has not been drawn
- **THEN** the line button appears on that card

#### Scenario: Full card while the line is open
- **WHEN** the player marks all 15 numbers of a card while the line is still open
- **THEN** only the line button appears for that card

#### Scenario: Finding the card to claim
- **WHEN** the player has five cards, is on the results tab, and the floating button says line on card 12
- **THEN** tapping it opens the game tab with card 12 in view and its line button ready, and no claim is sent yet

#### Scenario: Several cards can claim
- **WHEN** the marks of cards 3, 12 and 40 complete the line
- **THEN** one floating button says line, card 3, 1/3; tapping it shows card 3 and the button moves on to card 12, 2/3

### Requirement: Claim outcomes
The player screen SHALL show the state of each of the player's claims on its card: waiting for the host, rejected as not correct, correct but not a winner, or winner. When a figure is resolved, the screen SHALL tell the player whether they won it, with the amount they take, and announce the winners of that figure by name. That announcement SHALL float just above the bottom bar on every tab, without pushing the cards down, until the player closes it.

#### Scenario: Winning claim
- **WHEN** the host resolves the line with the player's claim as a winner
- **THEN** the card shows the winning line and a floating announcement says that the player won the line and the amount they take, on every tab until they close it

#### Scenario: Rejected claim
- **WHEN** the host rejects the player's incorrect bingo claim
- **THEN** the card shows the claim was not correct and that its marks were corrected, and the player can claim again

#### Scenario: Valid but too late
- **WHEN** the host resolves the line and the player's correct claim was made after the winning one
- **THEN** the card shows the claim as correct but not a winner

#### Scenario: Someone else wins
- **WHEN** the host resolves bingo for another player
- **THEN** the player screen announces the winner by name and the game shows as finished

### Requirement: Results for the player
When a game finishes, the player screen SHALL show its settlement on the payout panel: the prize pool, then a line group and a bingo group listing each winning player with the cards that won it and the total amount, and the host's share, which SHALL be left out when it is zero. A player who won a figure with several cards SHALL get one row with their cards and the sum of their prizes. It SHALL highlight what the player won and show the player's session balance: games played, spent, won and net. Until the next game opens, the settlement SHALL follow any correction made by the host.

#### Scenario: Player won the line
- **WHEN** a game finishes and the player won the line with 2,00 €
- **THEN** the payout panel shows the line row with the player's name and 2,00 €, marked as the player's prize, and the session balance includes it

#### Scenario: Player won the line with two cards
- **WHEN** the player won the line with cards 4 and 7 at 1,00 € each
- **THEN** the payout panel shows one line row with the player's name, cards 4 and 7 and 2,00 €, marked as the player's prize

#### Scenario: Host corrects winners
- **WHEN** the host corrects the winners after the game finished
- **THEN** the player's settlement and balance update without reloading

#### Scenario: Next game
- **WHEN** the host opens the next game
- **THEN** the player screen returns to card selection with the player's cards kept and their marks cleared

### Requirement: Prize figures for the player
During card selection, the player's game box SHALL show its figures in one compact neon strip of two rows of three cells, each with a small coloured label, an icon and the value: cards, amount owed (or paid), price per card, pool, line prize and bingo prize, the prizes for a single winner. The strip SHALL take far less height than separate counters on a small phone.

#### Scenario: Player sees the prizes
- **WHEN** a player opens the game tab during card selection on a 360-pixel-wide phone
- **THEN** the six figures fit in two rows above the quick pick, and the price per card shows in pink with the card icon

### Requirement: Automatic card order can be turned off
During the draw, the heading of the player's cards SHALL offer a sort toggle, shown with a sort icon rather than a filter icon. With it on, the cards SHALL be ordered by how few of their own marked numbers they lack for the figure in play, so a card ready to call comes first; balls drawn but not marked SHALL NOT count. The order SHALL refresh when the toggle is turned on and with every ball. When the cards are reordered, the carousel SHALL keep the position the player was on, so its first slide always holds the card closest to calling. With it off, the cards SHALL stay in the order the last sort left them in, with new cards added at the end. The toggle SHALL start off; once the player changes it, the choice SHALL be remembered on the device.

#### Scenario: Off by default
- **WHEN** a player opens the game on a device for the first time
- **THEN** the sort toggle is off and the cards keep their own order

#### Scenario: Turning off the order
- **WHEN** the sort has put card 2 before card 1, the player turns the order off and a ball is drawn
- **THEN** card 2 stays before card 1 and no card moves

#### Scenario: Turning on the order
- **WHEN** card 2 lacks one marked number for the line and card 1 lacks three, and the player turns the order on
- **THEN** card 2 comes before card 1

#### Scenario: Carousel keeps its position
- **WHEN** the player is on the second slide of the carousel and a ball reorders the cards
- **THEN** the carousel stays on the second slide, now showing the card ranked second

### Requirement: Compact game tab
The player's game tab SHALL use little vertical space above the cards, so that on a phone the first card starts in the upper half of the screen. The game number and phase SHALL share the panel title. During card selection, the counters and the card price SHALL share a row and the quick pick amount SHALL sit beside its button. While drawing, the prize pool and ball counters SHALL sit beside the drum and the last ball.

#### Scenario: First card on a phone while drawing
- **WHEN** a player on a 390 by 844 phone follows the draw
- **THEN** the drum, the last ball, the prize pool and the ball count fit in one panel, and the first card starts in the upper half of the screen

#### Scenario: Card selection on a phone
- **WHEN** a player on a 390 by 844 phone is in card selection
- **THEN** the counters, the price, the quick pick and the choose button fit in one panel above the player's cards

### Requirement: Player navigation
The player screen SHALL keep two bars in place while its content scrolls, on every tab and screen size. The top bar SHALL show the game code, a connection light, the language selector and the player's rest and leave buttons, in one row. The bottom bar SHALL hold the game, results and me tabs, each with a pixel icon and a label, fixed to the bottom of the screen even when the tab's content is short. The claim buttons SHALL appear right above the bottom bar. Content SHALL never hide behind either bar, and changing tab SHALL show the new tab from its top.

#### Scenario: Short tab
- **WHEN** a player opens the results tab before any game has finished
- **THEN** the tabs stay at the bottom edge of the screen

#### Scenario: Scrolling through many cards
- **WHEN** a player scrolls down through their cards
- **THEN** the top bar with rest and leave stays at the top and the tabs stay at the bottom, and the last card can be scrolled fully into view above the tabs

#### Scenario: Claim offer
- **WHEN** one of the player's cards completes a line
- **THEN** the claim button appears right above the tabs

### Requirement: Cards ordered by progress
While the game is drawing or paused, each of the player's cards SHALL show how many numbers it still needs for the figure in play, the line while it is open and then the bingo, counted on the player's device from the numbers the player has marked, right or wrong, never from the drawn balls. When none is missing the card SHALL say the figure can be called. The cards SHALL be ordered by that count, fewest first, ties by card number, and the order SHALL be recalculated only when a ball is drawn, so a card never moves while the player marks it; the reordering uses a short movement that is skipped when the player prefers reduced motion.

#### Scenario: Count follows the marks
- **WHEN** ball 42 is drawn and the player has not marked it yet
- **THEN** the count of their cards does not change until they mark 42

#### Scenario: Wrong mark
- **WHEN** the player marks a number by mistake that completes a row
- **THEN** the card says the line can be called

#### Scenario: Best card first on the next ball
- **WHEN** the player's marks leave card 7 one number from a line and a new ball is drawn
- **THEN** card 7 moves to the top of the player's cards showing "1 to go"

### Requirement: Claim state floating on the card
The state of a claim on a card, such as waiting for the Game Master, accepted or rejected, for the line or the bingo, SHALL float centred on the top edge of the card, without pushing the card down and without covering its numbers. Waiting for the Game Master SHALL stay while the claim waits; a winner, not correct or correct but late outcome SHALL show for a few seconds when it happens and then disappear, while a winning card keeps its winner mark beside its name.

#### Scenario: Waiting for the Game Master
- **WHEN** the player claims a line with card 9
- **THEN** "Line: waiting for the Game Master" appears on the top edge of card 9 and the card stays in its place

#### Scenario: Outcome is temporary
- **WHEN** the Game Master rejects the line claim of card 9
- **THEN** "Line: claim not correct, marks corrected" appears on card 9 and disappears after a few seconds

### Requirement: Card view choice
When the player holds more than one card, the heading of their cards SHALL offer three views, during card selection and during the draw:
- a carousel, the default, with one card at a time, the next one peeking, previous and next buttons and its position;
- a list with every card at full size;
- a compact list that leaves out the decorations of the card style, keeping every number readable and tappable.

The choice SHALL be remembered on the device. Moving between cards with the previous and next buttons SHALL glide smoothly, easing in and out, with the leaving and arriving cards fading into each other; with reduced motion it SHALL be instant. When the order of the cards changes, the carousel SHALL keep showing the card the player was looking at. Every card of the carousel and the lists SHALL keep the same size whether or not it can be marked, so a card waiting for review or held on paper is not smaller than the others. In the compact list no part of the frame SHALL cover the numbers, in every card style.

#### Scenario: Carousel by default
- **WHEN** a player with eight cards opens the game tab for the first time
- **THEN** one card is shown with its position, such as "1 of 8", and the best card comes first during the draw

#### Scenario: Same card after a ball
- **WHEN** a ball reorders the cards while the player looks at card 14 in the carousel
- **THEN** the carousel still shows card 14, at its new position

#### Scenario: Gentle move to the next card
- **WHEN** the player taps next in the carousel
- **THEN** the cards glide over about half a second, slowing down at the end, without jumps

#### Scenario: Card under review keeps its size
- **WHEN** card 9 waits for the Game Master and the player swipes through the carousel
- **THEN** card 9 has the same size as the other cards

#### Scenario: Compact jukebox
- **WHEN** a player with the jukebox style chooses the compact view
- **THEN** the rounded top of the frame does not cut the corners of the first row

#### Scenario: Compact list
- **WHEN** a player with eight cards chooses the compact view
- **THEN** the card decorations disappear, more cards fit on the screen, and the choice is kept after reloading

### Requirement: Game tab layout
The player's cards SHALL always be shown at a readable size, never shrunk to fit the height of the screen, because they are the most important part of the game tab; when the game box at its large size and a card do not fit together, the page scrolls, and the player can make the game box smaller or hide it. In portrait the cards SHALL take the full width available. On landscape screens the draw and the cards SHALL sit side by side, with the game box as a narrower column and the cards taking the larger part of the width; on short landscape screens such as phones held sideways the game box SHALL be a slim column so that the cards get most of the screen. The drum and the last ball SHALL grow to fill the game box. The paused notice SHALL float just above the bottom bar on every tab, saying that the Game Master is reviewing claims only while a claim waits, and otherwise only that the game is paused, visible even when the game box is hidden; the not taking part notice SHALL float on the bottom edge of the game box; neither pushes the cards down, and the claim buttons above the tab bar SHALL share one row.

#### Scenario: Card keeps its size
- **WHEN** a player follows the draw on a 390 by 844 phone with the game box at its large size
- **THEN** the card in the carousel takes the full width and the page may scroll a little

#### Scenario: Paused game
- **WHEN** the Game Master pauses the game to review a claim
- **THEN** the paused notice floats just above the bottom bar on every tab, even with the game box hidden, and the cards stay where they were

#### Scenario: Cards first on a phone held sideways
- **WHEN** a player follows the draw on an 844×390 phone in landscape
- **THEN** the game box is a slim column on one side and the cards take most of the screen

### Requirement: Drum or board view
The game box SHALL offer, in a single-line title that shows the game phase, icon buttons to choose between the drum view, with the drum and the last ball, and the board view, with every number from 1 to 90 and the drawn ones lit, drawn with as many numbers per row (9, 10, 15 or 18) as make them largest in the space available. Both views SHALL take exactly the same height. The player SHALL switch at any time and the choice SHALL be remembered on the device.

#### Scenario: Switching to the board
- **WHEN** the player chooses the board during the draw
- **THEN** the game box shows the board in place of the drum with the same height, and the cards do not move

### Requirement: Game box size
Because the player's cards matter most, the game box SHALL offer smaller and larger buttons in its title to choose between a large size, a small size and hidden, where only the title stays with the last ball drawn. While hidden, a small ball in the colour of the new ball SHALL roll into the title as the ball leaves the drum, and its number SHALL be written beside it, not inside, at the moment the large ball is shown to everybody else, so this view gives no head start over the drum, the board or the TV. The cards SHALL take the height the box frees. The choice SHALL be remembered on the device. While hidden, the paused notice SHALL not float, since the title already shows the phase.

#### Scenario: Following the draw on the TV
- **WHEN** the player taps smaller twice
- **THEN** only the title of the game box stays, showing the last ball, and the cards fill the rest of the screen

#### Scenario: New ball while hidden
- **WHEN** ball 22 is drawn while the game box is hidden
- **THEN** a small ball of 22's colour rolls into the title as the ball leaves the drum, and 22 is written beside it when the large ball is shown and the boards mark it

#### Scenario: Back to the drum
- **WHEN** the player taps larger on the hidden box
- **THEN** the box shows the drum or the board at the small size

### Requirement: Pool and balls always visible
While a game is drawing, paused or finished, the game number, the prize pool and the drawn balls out of 90 SHALL be shown in a strip fixed under the top bar, on every tab of the player screen, instead of inside the game box.

#### Scenario: Results tab
- **WHEN** the player opens the results tab during the draw
- **THEN** the strip under the top bar still shows the pool and the balls drawn

#### Scenario: Legible figures
- **WHEN** the strip shows the pool and the balls drawn
- **THEN** both figures use the same digits font, in which 2 and 8 and the euro sign are clearly distinct

### Requirement: Countdown to the next ball
While the game is drawing with automatic drawing on, the title of the player's game box SHALL show the seconds left until the next ball, whatever the size of the box, including hidden. The countdown SHALL start again with each ball and SHALL not show while the game is paused or the host draws by hand.

#### Scenario: Automatic drawing every 10 seconds
- **WHEN** the host turns on automatic drawing every 10 seconds and the player's game box is hidden
- **THEN** the title shows 10 counting down to the next ball, and it starts again from 10 when the ball is drawn

#### Scenario: Manual drawing
- **WHEN** the host turns automatic drawing off
- **THEN** the countdown disappears from the title

#### Scenario: Countdown starts when the ball is shown
- **WHEN** a ball is drawn with automatic drawing every 10 seconds
- **THEN** the countdown starts again from 10 when the ball's result is shown on the device, not before

### Requirement: Last ball on a collapsed game box
When the game box is collapsed, the header SHALL show the last ball rolling in, and the previous number SHALL disappear as soon as the new small ball starts rolling.

#### Scenario: New ball on a collapsed box
- **WHEN** 42 is shown and 17 is drawn
- **THEN** 42 disappears as the small ball starts rolling, and 17 appears when it stops

### Requirement: Extra pot notice for players
When the host changes the extra pot, each player SHALL get a dismissible notice with the new amount, and the pool figure of the card selection SHALL carry the "+ amount extra" label.

#### Scenario: Player told about the extra pot
- **WHEN** the host sets the extra pot to 1.50 €
- **THEN** the player sees a notice that the extra pot is 1.50 € and joins the pool when the game starts

### Requirement: Aborted game notice for players
When the host aborts a game, every player's phone SHALL show a floating notice saying the game was cancelled, that it starts again from card selection and that they keep their cards and payment. The notice SHALL stay until the player closes it.

#### Scenario: Player told about the abort
- **WHEN** the host aborts game 2 while Ana is playing
- **THEN** Ana's phone shows card selection and a notice that game 2 was cancelled, which stays until she closes it

### Requirement: Cards in columns
In the list and compact views, the player's cards SHALL be laid out in as many columns as fit at a readable card width, so that on landscape screens, tablets and desktops several cards are seen at a glance; on a portrait phone they SHALL stay in a single column. Columns SHALL keep the card order, including the order by progress, and the claim state floating on each card. The carousel SHALL keep showing one card at a time, sized to the space available.

#### Scenario: Compact cards on a phone held sideways
- **WHEN** a player with six cards chooses the compact view on an 844×390 phone in landscape
- **THEN** the cards sit in two columns beside the slim game box and four of them are visible at once

#### Scenario: List on a desktop
- **WHEN** a player with six cards chooses the list view on a 1440×900 screen
- **THEN** the cards sit in several columns instead of one narrow column

#### Scenario: Portrait phone
- **WHEN** a player with six cards chooses the compact view on a 390×844 phone in portrait
- **THEN** the cards stay in one column at the full width

### Requirement: Session statistics for the player
The player results SHALL show, besides the session balance, the player's lines and bingos won, biggest prize, best card and position in the ranking by amount won; the session's games played, total paid in prizes and most drawn number; and the top 3 players by amount won, the player with the most lines and the player with the most bingos. A figure, prize or card the player has not won SHALL be left out rather than shown as zero. The statistics SHALL follow any correction made by the host.

#### Scenario: Own highlights
- **WHEN** the player won a line of 2,00 € with card 12 and a bingo of 8,00 € with card 12, and is second in winnings
- **THEN** the results show 1 line, 1 bingo, a biggest prize of 8,00 €, card 12 as the best card and position 2

#### Scenario: Nothing won yet
- **WHEN** the player has not won anything in the session
- **THEN** the results show no biggest prize and no best card, and still show the session and the other players

#### Scenario: Other players
- **WHEN** Carmen leads in winnings and has the most bingos, and Luis has the most lines
- **THEN** the results show Carmen first in the top 3, Carmen as bingo leader and Luis as line leader

### Requirement: Session closed notice

When the host closes the session, every player's phone SHALL show a floating notice saying the session has ended. When the session has a gala, the notice SHALL invite the player to watch the awards gala on the TV. The notice SHALL stay until the player closes it, and the player SHALL still be able to see their results.

#### Scenario: Closing with a gala
- **WHEN** the host closes a session with finished games
- **THEN** each player's phone shows a notice that the session has ended and the awards gala begins on the TV, until the player closes it

#### Scenario: Closing without a gala
- **WHEN** the host closes a session before any game finished
- **THEN** each player's phone shows a notice that the session has ended, without mentioning the gala

### Requirement: Game box turned off by the host
While the host has the players' game box turned off, the player's game tab SHALL NOT show any part of it, including its title, buttons, last ball and countdown, and SHALL offer no control to bring it back. The cards SHALL take all its space, in portrait and landscape and in every card view. On large screens the carousel SHALL keep its card no wider than with the box on, centred. The strip under the top bar, the paused notice, marking and claiming SHALL work as with the box on.

#### Scenario: Turned off during the draw
- **WHEN** the host turns the box off while Ana follows the draw on a 390 by 844 phone
- **THEN** the box disappears, her first card starts right below the heading of her cards under the top strip, and her marks are kept

#### Scenario: Phone held sideways
- **WHEN** the box is off and a player holds an 844×390 phone in landscape
- **THEN** the cards take the full width, with no empty column

#### Scenario: New ball with the box off
- **WHEN** a ball is drawn while the box is off
- **THEN** the balls count in the top strip goes up and the number of the ball is not shown

#### Scenario: Paused with the box off
- **WHEN** the game is paused while the box is off
- **THEN** the paused notice floats just above the bottom bar

### Requirement: Not taking part with the game box off
While the host has the players' game box turned off, a player who is not taking part SHALL see, in the place of the cards, a notice saying so and that the draw can be followed on the TV.

#### Scenario: Not taking part with the box off
- **WHEN** a resting player opens the game tab while the box is off
- **THEN** they see a notice that they are not playing this game and can follow the draw on the TV

### Requirement: Game box changes during the game
Turning the players' game box off or on SHALL take effect on every phone at once, without reloading and without losing marks. When it is turned on again, it SHALL come back with the view and size the player had chosen on the device.

#### Scenario: Turned on again
- **WHEN** a player had chosen the board at the small size and the host turns the box off and on
- **THEN** the box comes back showing the board at the small size
