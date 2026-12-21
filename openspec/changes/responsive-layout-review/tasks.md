## 1. Shared foundations

- [x] 1.1 Document the short landscape query `(orientation: landscape) and (max-height: 32rem)` as a token comment in `web/src/ui/styles/`, and move the `max-height: 30rem` rules in `HostScreen` and `EntryScreen` to it; verify with a grep that no `max-height: 30rem` layout rule remains
- [x] 1.2 Give `TabBar` a vertical layout used in short landscape, keeping roles, ids and arrow-key navigation in both axes; verify in the sandbox at 740×360 that the tabs show as a rail and the keyboard still moves between them
- [x] 1.3 Make the `SessionBar` tools collapse to icon-only buttons below 30rem and in short landscape, with a slimmer bar in short landscape; verify that the host bar is one row at 360×740 and about 44 px high at 740×360
- [x] 1.4 Add the `wide` variant to `Dialog`, and slimmer title and actions in short landscape; verify that the settings dialog body keeps at least half the height at 740×360
- [x] 1.5 Make labels never break inside a word in `TabBar` and the segmented controls (shorter label sizes, `hyphens: none`); verify the host tab labels at 360×740

## 2. Fullscreen

- [x] 2.1 Add the `Fullscreen` port in `application/ports.ts`, the `BrowserFullscreen` adapter (standard API plus webkit fallback, `fullscreenchange` listener, refusals swallowed), and wiring in `main.ts`, `services.ts`, the sandbox and `tests/support/app.ts`; verify with `npm run check`
- [x] 2.2 Draw the `fullscreen` and `fullscreen-exit` pixel icons, add the English and Spanish messages, and build `FullscreenButton.svelte`, which is hidden when unavailable and mirrors the real state
- [x] 2.3 Render the button in `RoleScreen` for host, player and display; verify in Chrome that it enters and leaves fullscreen and follows Escape, and that it is hidden when the fake reports unavailable

## 3. Player

- [x] 3.1 Move the player dock (tabs, notices, claim bar) to the side rail in short landscape and re-anchor the floating notices, claim bar and winners notice so they do not cover the cards; verify at 740×360, 844×390 and 915×412
- [x] 3.2 Rework `PlayLayout`: cards as the larger column in landscape, and a slim game box column in short landscape with a smaller drum and ball; verify that the first card is visible without scrolling at 740×360
- [x] 3.3 Lay out the list and compact views of `MyCards` in an auto-fill grid with readable minimum card widths, keeping the flip animation and the order by progress; verify 2 columns at 844×390 and several at 1440×900, and 1 column on portrait phones
- [x] 3.4 Fit the cards toolbar at 360 px with icon segments and check the card min-widths; verify that there is no horizontal overflow at 360×740 with three cards in each view
- [x] 3.5 Size the carousel to its column and hide the peek when it does not fit; tighten `GameHud` so it stays on one row at 360 px; verify at 360×740 and 1024×768
- [x] 3.6 Use two columns in the player's "Me" tab on wide landscape screens and fit the leave and rest dialogs in short landscape; verify at 915×412
- [x] 3.7 Fit the card selection view and the catalogue in short landscape (card sized to the available height); verify at 844×390

## 4. Host

- [x] 4.1 Move the host tabs to the side rail in short landscape and re-anchor the claim banner so it never covers the stage or the abort button; verify at 740×360 and 1024×768
- [x] 4.2 In `GameSection`, put the view and the controls block side by side in short landscape, size the drum and ball by height, and remove the empty bands in portrait so draw ball stays above the tab bar; verify at 740×360 and 360×740
- [x] 4.3 Stop the card selection action bar from being sticky in short landscape; verify at 844×390 that the payments list and the strip are not covered
- [x] 4.4 Two-column layouts in short landscape for the settings form, the claim review (claims beside the card) and the paper card form (rows beside the preview), using the wide dialog; verify each at 740×360 and 915×412
- [x] 4.5 Use two columns for the players tab (add form beside the list) and the results tab (line beside bingo, wider marquee) on wide landscape screens, and keep winner names whole in portrait; verify at 915×412, 1440×900 and 360×740

## 5. Display

- [x] 5.1 Scale the prize table text with the screen and shorten long names with an ellipsis in the settlement, the invitation and the marquees; verify at 1920×1080
- [x] 5.2 Balance the board and the standings at 1024×768 and let the winner cards wrap; verify at 1024×768 (the best-effort portrait layout first added here was replaced by the minimum screen notice of 6.34)

## 6. Sandbox and review pass

- [x] 6.1 Add a sandbox scenario with one player holding six cards with different progress during the draw; verify it in the picker
- [x] 6.2 Re-run the screenshot audit for host, player and display at 360×740, 412×915, 740×360, 844×390, 915×412, 768×1024, 1024×768, 1440×900, 1920×1080 and 1080×1920, fix any remaining overflow or covered control, and run `npm run check` with no errors or warnings
- [x] 6.3 Hand over to the user for the manual review, and add the corrections they report to this change as new tasks before testing

### Corrections from the first manual review

- [x] 6.4 Keep the host tab bar fixed at the bottom of the screen in portrait, as in the player screen, reserving its height at the end of the content
- [x] 6.5 Keep the phone pixel size (`--px`, `--art-px` at 2px) in short landscape, so borders, icons and buttons are not 50% larger than in portrait
- [x] 6.6 In short landscape, put the game HUD on the same row as the session bar (fixed height, sticky for host and player), hiding the "Partida" prefix and the game number
- [x] 6.7 Host players tab in landscape: one-line player rows (name, cards, status, icon-only expel), and in short landscape the add form as one compact row above a full-width list
- [x] 6.8 Host access tab in landscape: the panels side by side in columns
- [x] 6.9 Player "Me" tab in short landscape: a narrower name column and three or more card styles per row; wider player notices so long winner lists do not grow tall

### Corrections from the second manual review

- [x] 6.10 Short landscape top bar: 2rem tool buttons inside the 2.75rem bar so they never stick out
- [x] 6.11 Redraw the fullscreen icons as solid neon corner brackets (outward to enter, inward to exit) and tint the exit icon pink so the current mode is obvious
- [x] 6.12 Move the fullscreen button: left of "Descansar" for the player, left of "Salir" for host and display
- [x] 6.13 Side rail: tabs centred vertically and taller (up to 4.5rem), and the rail width includes the left safe area so the tabs are not squashed in fullscreen on phones with a notch

### Corrections from the third manual review

- [x] 6.14 Paper card dialog in short landscape: the card preview centred vertically beside the rows
- [x] 6.15 Access tab: the invite and Game Master panels side by side with equal height in landscape, and the change code button moved into the Game Master panel under the show code button (no own panel) in every orientation

### Corrections from the fourth manual review

- [x] 6.16 Side rail with a stable `100svh` height so its tabs do not jump when the mobile browser toolbar hides on scroll
- [x] 6.17 Player game tab in short landscape: the side box and the cards section are two columns that fill the remaining height and scroll independently (the cards heading scrolls with the cards, so the cards keep their full size), and the page itself does not scroll
- [x] 6.18 Card catalogue in short landscape: toolbar as a side column, carousel arrows beside the card, and the card width derived from the available height so the whole card fits without scrolling
- [x] 6.19 Game HUD on narrow portrait phones: larger values (no longer shrunk to 0.75rem), with the game number hidden so the four figures fit on one row
- [x] 6.20 Host game box in short landscape fits without scrolling down to about 260px of height: slimmer panel padding, the auto draw interval on one row, compact control buttons and a stage sized from the remaining height
- [x] 6.21 Abort game as an icon button to the left of draw ball in every orientation; the auto draw state (off or countdown) right next to its title
- [x] 6.22 Live standings in short landscape: one-line header, slimmer rows and two columns, so 4 players fit at 260px of height and 8 at 340px; row heights stay constant whatever the number of rows, so the fit-to-height measuring cannot loop
- [x] 6.23 Host controls in short landscape with auto draw running: pause and switch off as pause icon buttons (accessible names kept), the interval label visually hidden, a compact countdown and a slightly wider controls column, so nothing overflows; sandbox scenario `auto-draw-running` to check this state
- [x] 6.24 Player game in short landscape: the side rails span the visible viewport again so their tabs stay vertically centred; the game box is centred in its column; the carousel shows the cards with side arrows and a width derived from the available height (touch cells 1.75rem and a one-line card header there), so the whole card fits from about 300px of height; list and compact views always show exactly two columns, so the numbers stay easy to tap even with the box minimised; the board view gets a wider side column and a one-line box header; the minimised game box overlays the left of the "your cards" heading so the cards take the whole area, and resizing the box animates with a view transition (instant without support or with reduced motion)
- [x] 6.25 Host abort game button moves to the game box header, after the drum/board/standings toggle, as a small red icon button set apart by a vertical divider so it does not read as another view option
- [x] 6.26 Player dock in short landscape spans the whole width beside the rail, so the claim bar and the notices use the full width; the cards heading grows to the height of the minimised game box so it never covers the first card's header
- [x] 6.27 Claim review dialog: the claim and candidate card grids collapse empty columns, so a single card fills the row and two cards share it only when there are two
- [x] 6.28 Automatic draw holds without a countdown while any claim waits (also after the host resumes with claims pending or registers a paper card claim): the server clears the next draw time and schedules a full interval once the claims are resolved; the host controls show "waiting for the claims" instead of a countdown frozen at 0
- [x] 6.29 Host pause and resume are not offered while a claim waits, like draw ball, since none of them can move the game on until the claims are resolved
- [x] 6.30 Auto draw countdown (host and player) stays at 0 while the new ball is being shown and only then starts from the full interval and counts down second by second, instead of jumping back to the interval and holding it frozen
- [x] 6.31 Player game in portrait: the game box (drum, board or minimised ball) stays pinned under the top bar while the cards scroll beneath it
- [x] 6.32 The line/bingo winners banner the player closed stays closed after reloading the page: the dismissed announcement (session code, game, figure and winning claims) is kept in local storage, so only a new announcement shows it again
- [x] 6.33 Prizes panel in landscape (player and host): the pool, Game Master share and extra pot rows span the whole width, and the figure sections sit in two equal columns of the same height (a single figure spans the whole width), instead of an auto-fitted grid that staggered them
- [x] 6.34 TV mode minimum screen: measured that the display fits from 1024×600 in landscape (960×540 scrolls, smaller or portrait screens overflow); below it or in portrait a `ScreenTooSmall` notice covers the display with the minimum size, a labelled fullscreen button and a leave TV mode button, both centred, the latter opening the usual confirmation, and disappears by itself once the screen meets the minimum; the now unused portrait and short-landscape display layouts were removed

## 7. Tests (only after human approval of the implementation)

- [x] 7.1 Unit tests for `BrowserFullscreen` with a fake document (available, enter, leave, prefixed WebKit API, change events, refused request)
- [x] 7.2 Component tests: the fullscreen button in every role (hidden when unavailable, names in Spanish, follows changes), the vertical `TabBar` keyboard navigation, `MyCards` list and compact slots in the grid with order kept, and icon-only top bar actions keeping their accessible names
- [x] 7.3 Auto draw tests: `resuming_after_a_claim_restarts_the_full_interval` became `resuming_with_a_claim_waiting_holds_the_countdown_until_it_is_resolved` (no next draw time while the claim waits; resolving it schedules a full interval), plus auto draw switched on while a claim waits staying held; `allowedHostActions` leaves out pause and resume while a claim waits
- [x] 7.4 Component tests for `Countdown`: it shows 0 until the drawn ball has been shown, then the full interval, then counts down; also when it appears mid-animation, and a device clock far behind the server is capped to the ball time plus the interval
- [x] 7.5 Tests for `storedText` and for the winners banner staying closed after a remount with the same announcement, and showing again for a new one
- [x] 7.6 Browser test for `ScreenTooSmall` (real viewport, since the rule is a media query): shown below 1024×600 or in portrait, hidden from 1024×600 in landscape, leave button calls `onleave`, fullscreen button labelled; the browser test project now resolves Svelte's browser build so it can mount components
- [x] 7.7 Run `npm test`, `npm run check`, `cargo test` and `openspec validate responsive-layout-review`
