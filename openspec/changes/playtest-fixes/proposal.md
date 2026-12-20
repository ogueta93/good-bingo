# Proposal

## Why

The game is now playable end to end in a room. Playing it surfaces small corrections, visual and gameplay, that are too small for a change each but must still be specified, tested and reviewed. This change collects them while the owner plays, and closes them together once the owner is happy with the result.

## What Changes

The list grows as corrections are requested. Each entry names the request, the capability it touches and whether it is visual or gameplay.

| # | Request | Kind | Capability |
|---|---------|------|------------|
| 1 | TV announcements float in the centre, group every name in one message, and congratulate the winners with their prizes until the host resumes | Visual and gameplay | `web/display-screen` |
| 2 | The TV never scrolls; the standings show only the leaders that fit | Visual | `web/display-screen` |
| 3 | With winners, the TV only congratulates; rejected claims are announced together only when nobody is left waiting and nobody won | Gameplay | `web/display-screen`, `web/ball-calling` |
| 4 | Cards get personality: nine neon-casino card styles with detailed frames and pixel decorations in the empty cells, all the same size; each player chooses theirs (neon sign by default), every screen shows a card in its holder's style, and the available cards a player browses use that player's style | Visual and gameplay | `bingo/players`, `server/realtime-protocol`, `web/player-account`, `web/appearance` |
| 5 | Line winning cards on the display mark only the completed line, so nobody can tell how close the winners are to bingo | Gameplay | `web/display-screen` |
| 6 | Many winners on the display: winning cards shrink to fit, and when they still do not fit only one winning card is shown in the neon sign style; many prizes are grouped by figure | Visual | `web/display-screen`, `web/appearance` |
| 7 | Changing the name or the card style, leaving the session and resting are only possible while no game is drawing or paused (resting stays limited to card selection) | Gameplay | `bingo/players`, `web/player-account`, `web/host-players` |
| 8 | Card ordering in the catalogue: the card number option is gone and "Last digits" becomes "Ending in…" | Visual | `web/player-cards` |
| 9 | The entry screen fits any device without scrolling, and the language selector is a small corner control that detects the language automatically by default | Visual | `web/session-entry`, `web/localization` |
| 10 | The host is called "Game Master" in every language | Visual | `web/localization` |
| 11 | The available cards panel collapses from its title (closed by default), and the player's game tab is compact so the cards start higher | Visual | `web/player-cards`, `web/player-game` |
| 12 | The player screen works like a modern app: a fixed bottom tab bar with icons, and a fixed top bar with rest and leave available on every tab instead of inside the me tab | Visual | `web/player-game`, `web/player-account` |
| 13 | Many cards without endless scrolling: cards ordered by what they still need with a "to go" count, the player's cards in a carousel, a list or a compact list; available cards in a centred carousel with a fixed toolbar, filters in a bottom sheet, and small take and remove buttons floating on the card | Visual | `web/player-game`, `web/player-cards` |
| 14 | A new game starts with more than 100 cards (17 series, 102 cards), and the create form says how many cards the chosen series make | Visual | `web/session-entry` |
| 15 | The "to go" count follows what the player marks, not the drawn balls, and claim states float on the card instead of pushing it down | Visual | `web/player-game` |
| 16 | The game tab fits the screen without scrolling: floating paused notice, larger drum and ball, a drum or board switch in the game box instead of the drawn balls drop-down, and pool and balls in a strip that is always visible | Visual | `web/player-game` |
| 17 | The cards matter most: the game box can be made smaller or hidden, keeps the same size for drum and board, and has a one-line title with icon buttons | Visual | `web/player-game` |
| 18 | Cards are never shrunk to fit the screen; scrolling is preferred so older players can read them | Visual | `web/player-game` |
| 19 | The icons of the drum, board, − and + buttons and of the carousel arrows are not centred in their buttons | Visual | `web/player-game` |
| 20 | In the balls figure 2 and 8 look alike, and the pool figure looks like a different font; both must use the same legible font | Visual | `web/player-game` |
| 21 | The paused notice is lost when the game box is hidden; it must float where it is always seen | Visual | `web/player-game` |
| 22 | A player can keep marking or unmarking a card after calling it, while the Game Master reviews it | Bug | `bingo/claims`, `web/player-game` |
| 23 | With several cards, the claim button does not make clear which card it calls | Visual | `web/player-game` |
| 24 | The "you won" message pushes the cards down and does not say how much the player wins | Visual | `web/player-game` |
| 25 | With many cards able to claim, the floating claim buttons would pile up | Visual | `web/player-game` |
| 26 | After a rejected claim the player has to fix their marks by hand; the card should start again from the correct marks | Gameplay | `bingo/claims`, `web/player-game` |
| 27 | The paused notice says claims are being reviewed when none is left | Visual | `web/player-game` |
| 28 | The winner and not correct messages stay on the card for good; they must be temporary | Visual | `web/player-game` |
| 29 | Other numbers, such as the prize in the congratulations, still use the font where 2 and 8 look alike | Visual | `web/appearance` |
| 30 | The Game Master's percentage must be editable and 0% by default | Gameplay | `web/session-entry`, `web/host-game-control` |
| 31 | On the TV the QR code sits on one side of a wide white box and looks bad | Visual | `web/display-screen` |
| 32 | The host does not see which line or bingo a player is calling | Gameplay | `bingo/claims`, `server/realtime-protocol`, `web/host-claims` |
| 33 | Automatic drawing does not need its own box; the game box should be compact, ordered and easy to read | Visual | `web/host-game-control` |
| 34 | Like the player, the host should always see the pool and the balls, and switch the game box between drum and board | Visual | `web/host-game-control` |
| 35 | The host's resume and draw buttons should sit with automatic drawing as game controls, and the rest of the box should make the drum, the ball and above all the board larger | Visual | `web/host-game-control`, `web/player-game` |
| 36 | The forgotten cards mechanic should be removed completely | Behaviour | `bingo/game-corrections`, `bingo/cards`, `bingo/prizes`, `bingo/session-stats`, `web/host-players` |
| 37 | Pausing only makes sense with automatic drawing; with manual drawing the host already chooses when to draw and when to review claims | Behaviour | `bingo/claims`, `bingo/game-session`, `server/auto-draw`, `web/host-game-control`, `web/host-claims` |
| 38 | On the TV the ball should be on the left and the drum on the right, with the animation mirrored | Visual | `web/display-screen` |
| 39 | Every place that shows numbers should use the typeface that tells 2 and 8 apart | Visual | `web/appearance` |
| 40 | Game codes mix letters and digits that are hard to tell apart; on the TV the invitation hint disappeared | Visual | `web/appearance` |
| 41 | The euro sign is not centred in the coin and bag icons | Visual | — |
| 42 | The coin and bag icons look bad; redo them in higher definition and let the Game Master choose euro, dollar or pound | Behaviour | `bingo/game-session`, `server/realtime-protocol`, `web/session-entry`, `web/host-game-control`, `web/appearance` |
| 43 | The euro symbol is badly drawn, the money bag looks bad and the ball icon has a square face instead of a round one | Visual | `web/appearance` |
| 44 | The euro symbol of the icons still does not look like the usual euro sign | Visual | `web/appearance` |
| 45 | The euro on the bag is too big and spills out of it, and the coin euro sits slightly too far right | Visual | `web/appearance` |
| 46 | Three more card styles: roulette (black and chrome table, red and black pockets with a green zero, green "NO MORE BETS" plate), jukebox (chrome cabinet, neon arch, speaker grill) and cabaret (red curtains, spotlights, "SHOWTIME"); chosen among four candidates, fortune teller dropped | Visual | `bingo/players`, `web/appearance` |
| 47 | The coin and bag icons should carry no currency symbol; the coin uses the freed space for more detail and the bag stays plain | Visual | `web/appearance` |
| 48 | Redraw the bag as an open sack overflowing with gold coins, with a rope tied at the neck, in the app's style | Visual | `web/appearance` |
| 49 | In the compact view some card styles cover the numbers with their frame, such as the jukebox's rounded top over the first row | Visual | `web/player-game` |
| 50 | In the carousel, a card waiting for the Game Master is smaller than the others | Visual | `web/player-game` |
| 51 | The host can draw another ball while claims are waiting | Behaviour | `bingo/claims`, `server/auto-draw`, `web/host-game-control` |
| 52 | The claims banner should float over every host tab without taking vertical space, open the review in a window over the host controller instead of a fixed box under the drawing panel, and the drawing controls should be centred vertically | Visual | `web/host-claims`, `web/host-game-control` |
| 53 | Boards mark a new ball before it has come out of the drum; it should be marked once the large ball is shown, on the TV, host and player boards | Visual | `web/display-screen` |
| 54 | TV announcements stay in the centre and hide the board; they should move up to the top bar and shrink after appearing | Visual | `web/display-screen` |
| 55 | The TV shows nothing when a line is won with manual drawing; winning should be announced as a spectacle in the app's style, and the pause should be announced too | Visual | `web/display-screen` |
| 56 | The voice should be one speaker button in the TV top bar showing on or off, the TV should show a rack of the last balls above the drum and the ball, and the balls and pool counters should be centred | Visual | `web/ball-calling`, `web/display-screen` |
| 57 | When one player wins a figure with several cards, the prize is shown split per card; it should show one row per player with their cards and total | Visual | `web/display-screen`, `web/player-game`, `web/host-game-control` |
| 58 | The TV live standings reorder before the new ball is shown, so a player overtakes another too early | Visual | `web/display-screen` |
| 59 | With the game box hidden the player only sees a plain line with the last number; it should show a small rolling ball in the ball's colour and then the number, in step with the drum, board and TV | Visual | `web/player-game` |
| 60 | The player cannot see how long is left until the next ball when the host draws automatically | Behaviour | `web/player-game` |
| 61 | The shadow of the drum's BINGO sign looks wrong on the TV, and the drum's lights are not centred | Visual | none (art fix) |
| 62 | Testing an announcement means playing a whole game; a development sandbox should show any screen with made-up data at once | Tooling | `web/dev-sandbox` |
| 63 | Two lights touch at each corner of the board's frame | Visual | none (art fix) |
| 64 | A docked claim announcement with many names is cut at the top of the TV | Visual | `web/display-screen` |
| 65 | With five winners the TV celebration shrinks the winning cards to almost nothing; the per-winner prize list wastes room since the prize is shared equally | Visual | `web/display-screen` |
| 66 | Player names may have 20 characters, which do not fit the TV; the limit should be 14, and the TV should fit 14-character names | Behaviour | `bingo/players`, `web/host-players`, `web/player-account`, `web/display-screen` |
| 67 | On common screen sizes (zoomed or windowed) the winning cards collapse into a squashed sliver or a single card | Visual | `web/display-screen` |
| 68 | The winners' prize is too small, an empty band is left under the cards, and the celebration vanishes abruptly | Visual | `web/display-screen` |
| 69 | The "LINE!"/"BINGO!" sign on the TV hides the celebration effects behind its solid black background | Visual | `web/display-screen` |
| 70 | The sandbox lacks a ten-bingo-winners case, and switching scenario means editing the address by hand | Tooling | `web/dev-sandbox` |
| 71 | The sandbox lacks cases where winners hold more than one winning card, for line and for bingo, with different numbers of players | Tooling | `web/dev-sandbox` |
| 72 | The sandbox lacks rounds where some claims win and others are rejected, or all are rejected, and the scenario list has grown too long to browse | Tooling | `web/dev-sandbox` |
| 73 | The prize table mixes line and bingo rows, groups every figure once it passes 6 cards whether or not they fit, and its right edge and corner bulbs are cut on the TV | Visual | `web/display-screen`, `web/host-game-control`, `web/player-game` |
| 74 | The prize table shows a Game Master's share row even when the host takes nothing | Visual | `web/display-screen`, `web/host-game-control`, `web/player-game` |
| 75 | The sandbox needs final prize tables for every way to win line and bingo, with and without a Game Master's share, and its made-up prizes ignored the leftover rules | Tooling | `web/dev-sandbox` |
| 76 | There is no way to see what the TV does when a claim, verdict, pause or ball arrives while another message is on screen | Tooling | `web/dev-sandbox` |
| 77 | A claim, a rejection, a new ball or a bingo win arriving during the line or bingo congratulations cuts them short | Behaviour | `web/display-screen` |
| 78 | In the claims review window the resolve button is lost at the end of the list, apart from Close, and both look alike | Visual | `web/host-claims` |
| 79 | The host cannot see the standings in the game box, and the "who is closest" list below it is no longer wanted | Visual | `web/host-game-control` |
| 80 | The server still estimates and sends win probabilities that nothing shows any more (reverted by 110) | Cleanup | — |
| 81 | When a game finishes, see results and next game sit below the game box instead of where the controls are | Visual | `web/host-game-control` |
| 82 | The host's player list has no search, shows a coin icon, and kicking a player out needs opening them first | Visual | `web/host-players` |
| 83 | A player's page repeats the name in its own box and the host cannot give random cards to a player | Behaviour | `web/host-players`, `bingo/cards` |
| 84 | Access QR codes can only be scanned; there is no way to send their links by WhatsApp, Telegram or the device's share menu | Behaviour | `web/host-access`, `web/host-players` |
| 85 | Kicking a player out is only offered in the list; adding random cards and registering a paper card take separate rows, and the paper card form pushes the player's cards down | Look and feel | `web/host-players` |
| 86 | The host's player list mixes online and offline players | Behaviour | `web/host-players` |
| 87 | The host can only remove paper cards from a player, with a large button under the card | Behaviour | `web/host-players`, `server/realtime-protocol` |
| 88 | The card icon looks like a generic ticket, not a bingo card | Look and feel | `web/appearance` |
| 89 | The rest icon is not clear; it should be a crescent moon with two "Z", also on the host's rest button | Look and feel | `web/appearance` |
| 90 | Players are not told when the Game Master renames them, sets them to rest, or gives or removes their cards | Behaviour | `web/player-account`, `server/realtime-protocol` |
| 91 | Each Game Master action shows its notice several times, and the notice has no visible way to close it | Bug | `web/player-account` |
| 92 | The old ticket-shaped card icon is still shown in the prize icon and the player's game tab | Look and feel | `web/appearance` |
| 93 | The settings form for the next game is always open in the game tab, taking space below the game box | Look and feel | `web/host-game-control` |
| 94 | In the display's invitation list the card icons shift with the length of the card count label | Look and feel | `web/display-screen` |
| 95 | Only the Game Master code can be hidden; the invitation and link code QR codes are always on screen | Behaviour | `web/host-access` |
| 96 | The host cannot record who has paid: anyone with cards plays, and drawing can start with nobody paid | Behaviour | `bingo/players`, `bingo/prizes`, `server/realtime-protocol`, `web/host-game-control`, `web/player-account` |
| 97 | Players get no notice when the game starts | Behaviour | `web/player-account` |
| 98 | The payment list uses one column on wide screens, and "Start drawing" and "Settings" scroll away with long lists | Look and feel | `web/host-game-control` |
| 99 | The pool during card selection does not reflect who has paid, and only the display shows it | Behaviour | `web/host-game-control` |
| 100 | The host loses sight of the last ball while showing the standings | Look and feel | `web/host-game-control` |
| 101 | The automatic interval starts when the ball is drawn, not when screens show it, so the wait between visible balls is shorter than set and screens drift | Behaviour | `server/auto-draw`, `web/player-game` |
| 102 | On a collapsed game box the previous number stays while the small ball rolls in | Look and feel | `web/player-game` |
| 103 | The card carousel jumps abruptly between cards with the arrow buttons | Look and feel | `web/player-game` |
| 104 | The display, the host and the player do not show what the line and the bingo are worth before the game | Behaviour | `web/display-screen`, `web/host-game-control`, `web/player-game` |
| 105 | The display's player list does not show who has paid or who is resting | Look and feel | `web/display-screen` |
| 106 | The display's congratulations show one tag per card, repeating a player with several winning cards | Look and feel | `web/display-screen` |
| 107 | The player cannot stop the cards being reordered by numbers left | Behaviour | `web/player-game` |
| 108 | The coin, pool and line icons are not clear enough | Look and feel | `web/appearance` |
| 109 | The display does not tell when the host expels a player | Behaviour | `server/realtime-protocol`, `web/display-screen` |
| 110 | The standings show how far each player's best card is, not their chance of winning with all their cards and the balls left | Behaviour | `bingo/claims`, `web/display-screen`, `web/host-game-control` |
| 111 | The player's selection counters take too much height on small phones and the card price is plain text | Look and feel | `web/player-game` |
| 112 | In the prize table the amount wraps under long winner labels and runs into them | Look and feel | `web/appearance` |
| 113 | The display hides the line and bingo prizes once the game starts | Feature | `web/display-screen` |
| 114 | When the prize is paid per card, the celebration does not say how much each winner takes | Feature | `web/display-screen` |
| 115 | The card order button looks like a filter and its meaning is unclear | Look and feel | `web/player-game` |
| 116 | The line prize box still looks available after the line has been won | Feature | `web/display-screen` |
| 117 | Prizes with 1 and 2 cent coins are awkward to pay; rounding to 5 cents and an extra pot carried to the next game | Feature | `bingo/prizes`, `server/realtime-protocol`, `web/host-game-control`, `web/session-entry`, `web/display-screen`, `web/player-game` |
| 118 | The card filters open as a bottom sheet instead of centred | Look and feel | `web/player-cards` |
| 119 | The top strip of host and player lacks the line and bingo prizes | Feature | `web/host-game-control` |
| 120 | The win celebrations on the display last too long | Look and feel | `web/display-screen` |

The change follows its own cycle:

1. Each requested correction is added to this list, specified as a delta of the affected capability, and implemented.
2. The owner reviews the result on screenshots or on a device, and can keep adding corrections.
3. Once the owner approves the whole set, the closing phase runs: tests for every correction, a bug hunt over the changed code, fixes for what it finds, and the usual commit, merge and archive.

## Capabilities

### New Capabilities

None so far.

### Modified Capabilities

- `web/display-screen`: floating announcements, congratulations with prizes, and a layout without scrolling.
- `web/ball-calling`: rejected claims are said aloud together, only when no claim is left waiting.
- `bingo/players`: every player has a card style, neon sign by default.
- `bingo/claims`: a card cannot be marked or unmarked while its claim waits for the host, a rejected claim corrects its card's marks to the drawn numbers, and claims keep the caller's marks.
- `server/realtime-protocol`: card styles are part of the public view and change with a new command; a new card under review error; claims carry the caller's marks; the protocol and journal versions go up.
- `web/player-account`: the player chooses their card style; rest and leave move to the top bar.
- `web/host-players`: the host renames players only between games.
- `web/host-claims`: the claimed card shows the caller's marks, the drawn balls and the wrong marks.
- `web/player-cards`: clearer card ordering options; available cards in a carousel with a fixed toolbar, filters in a bottom sheet, and take and remove buttons on each card.
- `web/player-game`: a compact game tab, fixed top and bottom bars, cards ordered by progress and carousel, list and compact views of the cards; the claim button on the card itself, and cards under review locked.
- `web/appearance`: twelve card styles of the same size, cards drawn in their holder's style, and legible digits everywhere.
- `web/session-entry`: the entry screen fits the screen without scrolling; new games start with 102 cards and the form shows the total; the Game Master's percentage is entered, 0% by default, and bingo takes the rest.
- `web/host-game-control`: the settings form takes the line and the Game Master's percentage, and bingo takes the rest; a compact game box with automatic drawing inside, the drum or board switch, and a fixed pool and balls strip.
- `web/localization`: an automatic language option, chosen by default, and the host called "Game Master".

## Impact

Unknown until corrections are requested; every entry in the list above records its own impact in the design and the tasks.
