# web/appearance Specification

## Purpose

Defines the look of the web interface: the project's own "neon night" casino pixel art, with neon frames, arcade buttons, LED counters, a marquee payout panel, pixel icons, the board, the drum and the balls, all drawn by the site at a whole-number pixel scale with colors from shared tokens. It also defines the reusable base components shared by every screen, which work on phones, tablets and TVs.

## Requirements

### Requirement: Base components
Screens SHALL be built from a shared set of base components:
- button, text field, number field and money field;
- panel, dialog, toast and neon frame;
- status badge, language selector and error message;
- HUD counter, pixel icon and money icon;
- drum and payout panel.

A screen SHALL NOT restyle these elements on its own.

#### Scenario: Error on any form
- **WHEN** a join and a create form each show a server error
- **THEN** both errors use the same error message component and look the same

#### Scenario: Same counter everywhere
- **WHEN** the host screen shows the balls drawn and the cards in play
- **THEN** both use the same HUD counter component and look the same

### Requirement: Pixel font
Titles, buttons and labels SHALL use a bundled pixel font that supports Spanish and English text, including accented letters, ñ, ¿, ¡ and the euro sign. Numbers on balls, the board, cards and HUD counters SHALL use the pixel digits. Body text, hints and form fields SHALL use a readable non-pixel font. The pixel font SHALL be bundled with the site, not loaded from a third-party service.

#### Scenario: Spanish title
- **WHEN** the host screen shows "Partida nº 2 · Elección de cartones"
- **THEN** the title is drawn in the pixel font with every accented letter in the same font

#### Scenario: Long hint
- **WHEN** a screen shows a hint of several lines
- **THEN** the hint uses the readable font

### Requirement: Screen sizes
Every screen SHALL be usable on a phone in portrait from 360 px wide, on tablets and on a 1920×1080 TV, without horizontal scrolling.

#### Scenario: Small phone
- **WHEN** the entry screen is opened on a phone 360 px wide
- **THEN** every field and button is visible and usable without horizontal scrolling

#### Scenario: Phone in landscape
- **WHEN** a screen is opened on a phone turned sideways, 640×360 px
- **THEN** it scrolls vertically, nothing needs horizontal scrolling, and a dialog fits within the screen height

#### Scenario: Large screens
- **WHEN** a screen is opened on a 1920×1080 TV or a larger monitor
- **THEN** text and controls are larger than on a laptop, growing with the screen up to twice the base size

#### Scenario: Notches and the on-screen keyboard
- **WHEN** a screen is opened on a phone with a notch or rounded corners, or the on-screen keyboard opens
- **THEN** no content sits under the notch or the corners, and the focused field stays visible above the keyboard

#### Scenario: User text size and zoom
- **WHEN** a person has set a larger text size in the browser or zooms in
- **THEN** the text grows accordingly

### Requirement: Accessible controls
Every control SHALL be reachable and usable with the keyboard, show a visible focus, have an accessible name in the current language, and offer a touch target of at least 44×44 px. Numbers on a bingo card are the one exception: a 9-column card must fit a 360 px phone, so each number SHALL offer at least 36 px wide and 44 px tall, with no gap that a tap could miss between neighbours. Text SHALL have a contrast ratio of at least 4.5:1 against its background.

#### Scenario: Keyboard only
- **WHEN** a person fills the join form using only the keyboard
- **THEN** they can reach every field and the join button, see where the focus is and submit the form

#### Scenario: Marking on a small phone
- **WHEN** a player marks numbers on a card on a phone 360 px wide
- **THEN** every number of the card is at least 36×44 px and the card needs no horizontal scrolling

#### Scenario: Card numbers by keyboard
- **WHEN** a player moves through a card with the keyboard
- **THEN** each number is reachable, shows the focus, and is announced with its value and whether it is marked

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

### Requirement: Number board
The board of drawn numbers SHALL be the site's own casino-style pixel board, drawn as a vector in the neon night palette. It SHALL have:
- a dark cabinet with a neon "BINGO" sign;
- a ring of bulbs that light in a chasing sequence;
- a dark, sunken socket for each number not drawn yet;
- a glowing ball in its decade's color for each drawn number.

The last ball SHALL pop in and carry a blinking halo.

#### Scenario: Ball lit on the board
- **WHEN** ball 43 is drawn
- **THEN** the 43 on the board turns from a dark socket into a glowing ball of the forties' color, pops in and blinks with a halo, and the previous last ball keeps its color without a halo

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion watches the board
- **THEN** the bulbs stay still and the last ball shows its halo without popping or blinking

### Requirement: Drawing drum
Every screen that shows a drum SHALL show the site's own pixel-style drum, drawn as a vector so it stays sharp at any size. It SHALL have:
- a glass globe with balls inside and a neon rim;
- a crank and a stand;
- a base with a neon "BINGO" sign and lights;
- an exit tube with a tray.

Its colors SHALL be settable as a whole.

#### Scenario: Drum without the kit
- **WHEN** someone opens the entry screen on any build
- **THEN** the entry screen shows the site's own neon drum

### Requirement: Drum animation
When a ball is drawn, the globe, the balls inside and the crank SHALL turn for about a second. The drawn ball SHALL then drop out through the tube as a small ball and roll along the tray, and the large ball SHALL grow from the end of the tray. While the host waits for a ball, the drum SHALL keep turning. The large drum on tablets and larger screens SHALL turn the same way as the small one on phones.

#### Scenario: Ball drawn on the display
- **WHEN** the host draws ball 37 while a TV shows the display
- **THEN** the drum turns with its balls moving inside, a small ball of the thirties' color drops out and rolls along the tray, and the large 37 grows next to the drum

#### Scenario: Large drum spins
- **WHEN** the host draws a ball on a tablet or larger screen
- **THEN** the large drum turns until the ball is out, unless the person prefers reduced motion

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion sees a ball drawn
- **THEN** the drum stays still and the new ball appears at once

### Requirement: Neon night look
Every screen SHALL use the project's own "neon night" casino style:
- a dark night background;
- pieces outlined with pixel neon tubes in a small set of tones (pink, cyan, gold, green, violet and red), each with a soft glow;
- titles and signs lit like neon signs.

Colors SHALL come from shared tokens, so a tone changes everywhere at once. Text SHALL keep a contrast ratio of at least 4.5:1 against its background, with or without the glow.

#### Scenario: Entry screen
- **WHEN** someone opens the site
- **THEN** the entry screen shows the role choices and forms in neon-framed panels with arcade buttons on the night background

#### Scenario: Readable glow
- **WHEN** a button label or a panel title glows
- **THEN** the text itself stays sharp and keeps a 4.5:1 contrast against the surface behind it

### Requirement: Own pixel pieces
Frames, buttons, counters, the payout panel, the tab bar, badges, banners and icons SHALL be the project's own pixel art, drawn as vectors generated by the site. They SHALL NOT use any third-party image. Their colors SHALL be set through the tone tokens. Their pixels SHALL land on whole-pixel steps at every screen size. Pieces that grow with their content SHALL keep their corners pixel-exact and stretch only along their plain edges.

#### Scenario: Long translated label
- **WHEN** a button carries the label "Empezar el sorteo"
- **THEN** the button grows wider, its corners and neon outline stay pixel-exact, and the whole label is visible

#### Scenario: Finer frames on a TV
- **WHEN** the display screen is shown on a 1920×1080 TV
- **THEN** the panel frames are drawn with smaller pixels than the drum, and the drum and the ball keep their large size

### Requirement: Arcade buttons
Buttons SHALL be chunky pixel arcade buttons in their variant's tone. Each button SHALL show distinct drawings for:
- rest;
- hover, where the neon brightens;
- pressed, where the button sinks;
- busy;
- disabled, where it is dimmed and unlit.

#### Scenario: Button states
- **WHEN** a person points at, presses, or cannot use a button
- **THEN** the button shows its hover, pressed or disabled drawing

### Requirement: Pixel icons
The site SHALL draw its own pixel icons for: coin, money bag, ticket, winning ticket, ball, card, board, scratch card and the card mark. Each icon SHALL take its color from the surrounding tone. Each icon SHALL be hidden from screen readers when a text label says the same thing.

#### Scenario: Counter icons
- **WHEN** the host screen shows the pool and the cards in play
- **THEN** the pool counter shows the site's money bag and the cards counter shows the site's ticket

### Requirement: Own pieces on each screen
- The host and player screens SHALL show the prizes on the site's marquee payout panel.
- The player screen SHALL show the marks on the player's cards with the site's neon dauber mark, and owed amounts with the site's coin.
- The display screen SHALL show the marks on winning cards with the site's dauber mark and the prizes on the marquee payout panel.

#### Scenario: Host draws a ball
- **WHEN** the host draws a ball
- **THEN** the draw button is a green arcade button with a translated label, and the pool and prizes are shown on the marquee payout panel with translated labels and amounts

#### Scenario: Player marks a number
- **WHEN** a player marks a number
- **THEN** a neon dauber mark appears over the number, and the number stays readable

#### Scenario: Display shows the prizes
- **WHEN** the game ends while a TV shows the display
- **THEN** the TV shows the prizes on the marquee payout panel

### Requirement: Same look in every build
Every build SHALL show the same look, the same pieces and the same layout, whatever files exist on the machine that builds it. No screen SHALL show a missing image.

#### Scenario: Other art on the machine
- **WHEN** the site is built on a machine with other art next to the project
- **THEN** the built site contains none of it and looks the same as the published site

### Requirement: Ball animations
When a page opens with a ball already drawn, that ball SHALL roll in next to the drum. A newly drawn ball SHALL come out of the drum as described in "Drum animation". When a person has asked their system to reduce motion, the interface SHALL show the final state without animating.

#### Scenario: New ball
- **WHEN** the display opens while ball 12 is the last ball
- **THEN** ball 12 rolls in next to the drum

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion sees a ball drawn
- **THEN** the new ball appears at once without animation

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

### Requirement: Short landscape screens
On screens in landscape no taller than about 32rem, such as phones held sideways, every role screen SHALL save height for its content:
- the top bar SHALL be a single slim row whose actions show only their icons, keeping their accessible names;
- the section tabs SHALL move from the bottom bar to a slim rail on the side, with icons and short labels that never break inside a word;
- panel titles and the prize strip SHALL each take a single short row.

Floating claim bars and notices SHALL not cover the cards or the controls the person needs to answer them.

#### Scenario: Player on a phone held sideways
- **WHEN** a player follows the draw on a 740×360 phone in landscape
- **THEN** the top bar is one slim row, the tabs sit in a rail on the side, and the first card is visible without scrolling

#### Scenario: Host on a phone held sideways
- **WHEN** the host draws balls on an 844×390 phone in landscape
- **THEN** the draw ball button is visible without scrolling

### Requirement: Dialogs on short landscape screens
On short landscape screens, dialogs SHALL use the width of the screen: forms and reviews with two parts SHALL show them side by side, the dialog SHALL grow up to almost the full width when its content needs it, and its title and actions SHALL be compact enough that the content keeps at least half of the screen height. This applies at least to the host's settings, claim review and paper card form, and to the player's leave and rest dialogs.

#### Scenario: Claim review on a phone held sideways
- **WHEN** the host reviews a line claim on a 740×360 phone in landscape
- **THEN** the list of claims and the card being reviewed sit side by side and the discard and resolve actions are visible

#### Scenario: Paper card form on a phone held sideways
- **WHEN** the host types a paper card on a 915×412 phone in landscape
- **THEN** the number rows and the card preview sit side by side

### Requirement: Comfortable sizes on every screen
On every screen size, controls, labels and counters SHALL keep a readable size, never smaller than the small text size nor larger than needed. Labels SHALL not break inside a word, and a 360 px wide phone SHALL never need horizontal scrolling, including during the draw with several cards. A top bar SHALL stay on one row on phones by showing long actions, such as leaving the device, as icon buttons.

#### Scenario: Cards toolbar on a small phone
- **WHEN** a player with three cards follows the draw on a 360×740 phone
- **THEN** the order button and the three view options fit on the cards heading without horizontal scrolling

#### Scenario: Host tabs on a phone
- **WHEN** the host opens the game on a 360×740 phone
- **THEN** the bottom tab labels such as "Jugadores" and "Resultados" stay whole

#### Scenario: Host top bar on a phone
- **WHEN** the host opens the game on a 360×740 phone
- **THEN** the game code, the connection state, the language, fullscreen and leave fit in one row

### Requirement: Site icon
The site SHALL have its own icon, the bingo drum in pixel art, for the browser tab, the bookmarks and the home screen of phones.

#### Scenario: Browser tab
- **WHEN** a person opens the site
- **THEN** the tab shows the drum
