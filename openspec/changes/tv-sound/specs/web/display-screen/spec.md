## MODIFIED Requirements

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

