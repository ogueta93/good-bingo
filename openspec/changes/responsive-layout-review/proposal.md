## Why

An automatic visual audit of the host, player and display screens at sizes from 360×740 phones to 1920×1080 TVs shows that the app was tuned for portrait phones and wide screens, but not for phones held sideways. On landscape phones (heights of 360–412 px), the top bar, the HUD and the bottom tab bar take most of the height:
- the player's cards and the host's draw controls fall out of view;
- dialogs leave only a strip of content between their title and their actions.

There are also smaller problems elsewhere:
- horizontal overflow on 360 px phones;
- tab labels breaking mid-word;
- a single narrow card column on tablets and desktops;
- tiny prize text on the TV.

The player plays with several cards, so landscape is also an opportunity: it should give the cards the space and show several at once. People also want the game to take the whole screen, which today needs browser menus.

## What Changes

- **Short landscape screens** (landscape with a height up to about 32rem) get a dedicated layout for every role:
  - the top bar shrinks to one slim row with icon-only actions;
  - the section tabs move from the bottom bar to a slim side rail;
  - panel titles and HUD rows take less height.
- **Player:**
  - In landscape, the cards become the main element of the game tab. The game box becomes a narrow side column that can still be resized or hidden.
  - In landscape, the list and compact views lay the cards out in as many columns as fit at a readable width.
  - The carousel shows one card sized to the space.
  - Tablets and desktops also get several columns in list and compact.
  - The cards toolbar no longer overflows on 360 px phones.
  - In landscape, the claim bar, notices and winner notice no longer cover the cards.
- **Host:**
  - On landscape phones the draw controls sit beside the drum.
  - The card selection action bar stops being sticky on short screens.
  - The bottom tabs no longer break labels mid-word.
  - In portrait, the drum area wastes less space and "Draw ball" stays above the tab bar.
- **Dialogs** use the width on short landscape screens:
  - settings, claim review and the paper card form put their content in two columns;
  - wide dialogs grow up to almost the full width;
  - the body keeps at least half of the screen height.
- **Lists and panels:**
  - the host players tab and results use two columns on wide landscape screens;
  - the player's "Me" tab uses two columns;
  - the results marquee no longer sits in a narrow column on wide screens.
- **Display:**
  - Minimal fixes for the TV: larger prize table text, player names that never break letter by letter, and a better balance between the board and the standings at 1024×768.
  - Portrait screens are best effort: sections stack and lists use fewer columns.
- **Fullscreen toggle:** an icon button in the top bar of every role enters and leaves fullscreen. It is shown only where the browser supports it.
- **Sandbox:** a scenario with a player holding six cards during the draw, to check several columns.
- The user will review the result by hand afterwards and add corrections to this change.

## Capabilities

### New Capabilities
- `web/fullscreen`: entering and leaving fullscreen from any role screen.

### Modified Capabilities
- `web/appearance`: screen sizes gain a short landscape layout for the top bar, the tabs and the dialogs, and the 360 px phone rule covers the game screens.
- `web/player-game`: the card view choice and the game tab layout change in landscape and on wide screens.
- `web/host-game-control`: the host's game box on landscape phones and the card selection bar on short screens.
- `web/display-screen`: legible prize table and names on the TV, and a minimum screen of 1024×600 in landscape for TV mode, with a notice below it.
- `web/dev-sandbox`: scenario with six cards for one player.

## Impact

- **Frontend only (`web/`):**
  - `RoleScreen`, `SessionBar`, `TabBar`, `Dialog`
  - player: `PlayerScreen`, `PlayLayout`, `MyCards`, `OwnCard`, `ClaimBar`, `PlayerNotice`, `GameStage`, `GameHud`, me tab
  - host: `HostScreen`, `GameSection`, `ClaimBanner`, `ClaimReview`/`FigureClaims`, `SettingsForm`, `PaperCardForm`, players and results sections
  - display: `DisplayScreen`, settlement and invitation pieces
  - shared: `SettlementPanel`/`PayoutPanel`
- **New:**
  - a fullscreen port and browser adapter, following the hexagonal rule used for the camera;
  - a pixel icon pair for entering and leaving fullscreen;
  - messages in English and Spanish.
- **Unchanged:** no protocol or backend changes, and no new dependencies.
