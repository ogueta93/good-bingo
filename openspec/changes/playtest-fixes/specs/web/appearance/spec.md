## ADDED Requirements

### Requirement: Prize amounts in their own column
In the prize table, every amount SHALL sit in its own column on the right, separated by a line from the player's name and cards. Long names SHALL wrap inside their column and never push the amount below them.

#### Scenario: Long winner label on a phone
- **WHEN** "Ana Belén Ruiz (cards 1 and 2) (you)" wins €1.60 on a 360-pixel-wide phone
- **THEN** the label wraps on two lines and €1.60 stays on the right, in its column

### Requirement: Coin, pool and line icons
The coin icon SHALL be a casino chip with a striped edge and a plain centre; the pool icon SHALL be a treasure chest with coins; the line prize SHALL use an icon of five balls in a row. They SHALL be drawn with enough pixels to stay sharp on phones and large screens.

#### Scenario: Line prize counter
- **WHEN** the line prize is shown
- **THEN** its counter uses the five-ball icon

### Requirement: Detailed money icons
The coin, bag and ball icons SHALL be drawn as pixel art at twice the resolution of the other icons, in the same outlined and lit neon style. The coin and the bag SHALL carry no currency symbol: the coin SHALL have a reeded edge, a raised rim and an embossed star, and the bag SHALL read as an open money sack, with a round body, a rope tied around the neck with hanging ends, and a rolled mouth overflowing with outlined gold coins that stay gold whatever the icon's colour. The ball icon SHALL look like the game balls, with a round white face. Amounts SHALL be written with the session currency's symbol, and the pixel digits SHALL include $ and £.

#### Scenario: Pool counter in dollars
- **WHEN** a session in dollars shows its pool
- **THEN** the counter shows the bag full of gold coins with no symbol, and the amount with the $ sign

#### Scenario: Balls counter
- **WHEN** a screen shows the balls counter
- **THEN** its ball icon has a round white face like the drawn balls

### Requirement: Card styles
Cards SHALL be drawn in one of the card styles, each with its own detailed neon-casino frame and its own pixel decorations in the empty cells:

| Style | Frame | Empty cells |
|-------|-------|-------------|
| Neon sign | Pink and cyan neon tubes on a dark brick wall, with a "Bingo" sign | Neon outlines of stars, hearts, moons, bolts and sparkles |
| Marquee | Red plate with chasing light bulbs and a "BINGO" plate | Stars, sparkles and coins |
| Slot machine | Chrome with bolts, three reels and a "JACKPOT" plate | Cherries, sevens, bells and gems on reel windows |
| Arcade | Violet cabinet with scanlines, a score bar and "PUSH START" | Joysticks, coins, hearts and bolts |
| Deck of cards | Cream card with a double gold border and corner indexes | Spades, hearts, clubs and diamonds |
| VIP ticket | Pink ticket with perforated edges and a VIP stub | Chips, coins and stars |
| Synthwave sunset | Striped sun over mountains and a neon grid floor | Suns, bolts, sparkles and moons |
| Lucky table | Green felt with a gold rail | Clovers, horseshoes, dice and chips |
| VIP jewel | Black and gold art deco with stepped corners and a crown | Gems, crowns, diamonds and sparkles |
| Roulette | Black lacquer and chrome table with red and black pockets and a green zero around the edge, wheel spokes behind a white "BINGO" and a green "NO MORE BETS" plate | Roulette wheels, chips, coins and diamonds |
| Jukebox | Rounded chrome cabinet with a cyan, gold and pink neon arch, a glowing "BINGO" and a speaker grill | Notes, records, stars and hearts |
| Cabaret | Red velvet curtains with a scalloped valance, spotlight beams and a "SHOWTIME" title | Top hats, stars, sparkles and hearts |

Every piece SHALL be the project's own pixel art. At the same width, every style SHALL have the same width and height, so changing style never moves the layout. Numbers, drawn numbers, marks and problem cells SHALL look and read the same in every style. Animated details SHALL stay still when the user prefers reduced motion.

#### Scenario: Same size in every style
- **WHEN** the same card is drawn at the same width in the neon sign and in the slot machine style
- **THEN** both cards have the same width and height

#### Scenario: Reduced motion
- **WHEN** the user prefers reduced motion and a card uses the marquee style
- **THEN** the light bulbs do not chase

### Requirement: Legible digits
Every number on screen SHALL use the same pixel typeface, Jersey 10, in which 2 and 8, and the euro sign, are clearly distinct: text in the pixel font takes its digits and euro sign from it, and the pixel digits drawn on balls, the board, cards, counters and standings are its glyphs. Digits SHALL sit at the same height as the letters around them. Game, Game Master and link codes SHALL be written entirely in Jersey 10, letters included, wherever they are shown or typed.

#### Scenario: Prize message
- **WHEN** a player reads "You take €2.10" or a card numbered 28
- **THEN** the 2, the 8 and the euro sign cannot be mistaken for one another

#### Scenario: Same digits everywhere
- **WHEN** the number 28 appears on a ball, on the board, on a card and in a counter
- **THEN** it has the same digit shapes in all of them

#### Scenario: Codes
- **WHEN** a game, Game Master or link code such as "B8S5Z2" is shown on any screen or typed into the join form
- **THEN** all its letters and digits use Jersey 10, so B and 8, S and 5, and Z and 2 cannot be mistaken

### Requirement: Cards in their owner's style
Every screen SHALL draw a card in the style of the player who holds it: the player's own cards, the host's player and claim lists, and the display's claim and winning cards. The available cards a player browses SHALL be drawn in that player's own style. A card with no known holder, such as a paper card being registered, SHALL use the neon sign style, and so SHALL a card whose holder's style is unknown. The display MAY also fall back to the neon sign style when it shows a single card on behalf of many winners.

#### Scenario: Winning card on the display
- **WHEN** Ana, whose style is the lucky table, wins the line
- **THEN** the display congratulation shows Ana's card with the lucky table frame

#### Scenario: Card in the catalogue
- **WHEN** a player whose style is the slot machine browses the available cards
- **THEN** the available cards use the slot machine style

### Requirement: Card and rest icons
The icon for cards SHALL be drawn at the detailed resolution as a small neon bingo card: a glowing frame studded with gold marquee bulbs, a gold header and three rows of white number cells, blanks and daubed cells in the icon's colour. Every icon standing for cards SHALL use that drawing, including the game tab of the player's phone, and the prize icon SHALL be the same card with a gold star over its corner. No icon SHALL keep the old ticket shape. The icon for resting SHALL be drawn at the same resolution as a crescent moon with a small and a large "Z" floating beside it. Both SHALL stay recognisable from the smallest buttons to the TV counters.

#### Scenario: Prize table
- **WHEN** the TV shows the prize table
- **THEN** each winner row shows the neon bingo card with the gold star

#### Scenario: Resting button
- **WHEN** a player or the Game Master sees a resting button
- **THEN** it shows the crescent moon with the two "Z"

## MODIFIED Requirements

### Requirement: Game balls
Drawn balls SHALL be the site's own pixel-style balls. Each ball SHALL be drawn as a vector, so it stays sharp at any size. Its color SHALL be set by the decade of its number, from the neon night palette. The number SHALL sit centered on the ball's white face, drawn with pixel digits at the same size for one-digit and two-digit numbers, so both fit the face.

#### Scenario: Two-digit ball on a TV
- **WHEN** ball 62 is drawn while a TV shows the display
- **THEN** the large ball is sharp, the number 62 sits centered inside the white face, and its color matches the other balls of the sixties

#### Scenario: Same ball without the kit
- **WHEN** ball 7 is drawn on any build
- **THEN** the ball is the site's own ball, with the 7 at the same digit size as two-digit numbers and centered on the face

### Requirement: Pixel numbers
Numbers on balls, the board, cards and HUD counters SHALL be drawn with pixel digits taken from the Jersey 10 typeface on whole-pixel steps, so that every digit is sharp at every size. The digits SHALL include the characters needed for amounts, counts and percentages: `,`, `.`, `€`, `/`, `:`, `-` and `%`. Screen readers SHALL still read each number or amount.

#### Scenario: Board on a phone
- **WHEN** the board is shown on a phone 360 px wide
- **THEN** every number is sharp and fits its cell without covering the neighbouring balls

#### Scenario: Pool counter
- **WHEN** the pool is 12,50 € in Spanish
- **THEN** the counter shows "12,50 €" in pixel digits, and a screen reader reads the amount
