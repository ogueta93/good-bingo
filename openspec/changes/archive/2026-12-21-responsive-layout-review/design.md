## Context

The proposal explains the motivation (see proposal.md - Why). This section only records the current state that shapes the approach. The automatic audit ran on sandbox scenarios at these sizes:
- phones in portrait: 360×740 and 412×915;
- phones in landscape: 740×360, 844×390 and 915×412;
- tablets: 768×1024 and 1024×768;
- desktop: 1440×900;
- TV: 1920×1080 and 1080×1920.

What it found:

- **One layout break: 30rem.** Most responsive rules switch at `max-width: 30rem` (narrow phones) or `min-width: 64rem` (wide screens). Short heights are handled only in pieces:
  - `HostScreen` and `EntryScreen` use `max-height: 30rem`;
  - `Dialog` uses `(orientation: landscape) and (max-height: 32rem)`, added for the scanner.
- **The chrome eats landscape phones.** Every role uses `RoleScreen`, whose header is `SessionBar` with the role's actions in its tools slot. The host and the player then add a bottom `TabBar` dock that is fixed and measured into CSS variables (`--dock-height`, `--tab-bar-height`). On a 360 px high screen, the header (about 75 px), the HUD strip (about 35 px) and the bottom dock (about 75 px) leave about 180 px for content.
- **Player game tab.**
  - `PlayLayout` puts the side (game box) and the cards side by side only from `min-width: 40rem` in landscape, with columns `1fr 1.2fr`.
  - `MyCards` renders the list and compact views as one column of full-width slots, and the carousel through `Carousel`.
- **Top bar actions.**
  - The display already has an icon-only mute button.
  - The host and the player use labelled buttons ("Salir en este dispositivo", "Descansar", "Salir"), which wrap the bar to two rows on portrait phones.
- **Camera pattern.** The camera is reached through the `Camera` port with a `BrowserCamera` adapter and a fake in tests. Fullscreen follows the same pattern.

## Goals / Non-Goals

**Goals:**
- One named breakpoint for short landscape screens, used the same way by every role and by `Dialog`.
- Layout changes in CSS and small structural props. Game behaviour, protocol and stored choices stay unchanged.
- The cards view mode stays one stored choice. Columns depend on the space available, not on a new setting.

**Non-Goals:**
- Redesigning the display for portrait or small screens. TV mode needs at least 1024×600 in landscape and shows a notice below that.
- Changing the content or order of the information on each screen beyond what is needed to fit it.
- Supporting fullscreen where the browser API is missing, such as iPhone Safari. There is no fallback hack.

## Decisions

1. **Short landscape is `(orientation: landscape) and (max-height: 32rem)`.**
   - It covers phones held sideways (heights of 360–430 px), and tablets in landscape (768 px and more) stay out.
   - It matches the query already in `Dialog`, so dialogs and screens switch together.
   - Because CSS custom media are not available without a plugin, the query is repeated literally. It is listed once in `styles/` as a documented token comment so every copy can be found.
   - The existing `max-height: 30rem` rules in `HostScreen` and `EntryScreen` move to the new query.
   - Alternative considered: a JS orientation store driving classes. Rejected: CSS media queries need no hydration and match the existing style.

2. **Tabs become a side rail on short landscape screens.**
   - `TabBar` gets a vertical orientation, laid out with CSS only. It keeps the same roles, keyboard handling (arrow keys work in both axes) and ids.
   - `PlayerScreen` and `HostScreen` move the dock to a fixed left rail of about 4.5rem. Content gets `padding-inline-start` instead of `padding-bottom`.
   - The floating notices and claim bars are re-anchored to the content area: bottom of the content, right of the rail.
   - Alternative considered: putting the tabs inside the top bar. Rejected: four host tabs plus the game code, the language, fullscreen and leave do not fit in 740 px.

3. **Top bar actions collapse to icons.**
   - `SessionBar` gets a `compact` variant driven by CSS: `max-width: 30rem`, or short landscape.
   - Buttons in its tools slot render their label as visually hidden text, through the existing `Button iconOnly` behaviour, toggled with a `:global` rule on the bar. The accessible name stays.
   - The bar padding and the code font shrink in short landscape, so the bar is one row of about 44 px.

4. **Player cards: a responsive grid for list and compact.**
   - `MyCards` renders list and compact slots in a grid with `repeat(auto-fill, minmax(var(--card-min), 1fr))`.
   - `--card-min` is the smallest readable card width per view: about 18.5rem for compact and 21rem for list.
   - On portrait phones that minimum exceeds the width, so it falls back to one column by itself.
   - `animate:flip` keeps working on grid items, so the order by progress still animates.
   - `PlayLayout` uses columns of about `minmax(14rem, 0.6fr) minmax(0, 1.4fr)` in landscape from 40rem. In short landscape it uses a slim side column of about 15rem, with the drum and ball stacked and smaller.
   - The carousel stays one card, sized by its column width, and the peek is hidden when the column is narrower than two cards.
   - Alternative considered: a fourth "grid" view mode. Rejected: the user asked for list and compact to show columns, and a new mode adds a stored choice to migrate.

5. **The 360 px toolbar fits through icon segments.**
   - The three view options in `MyCards` get pixel icons and show their labels only from 30rem up. The segmented control keeps its labels as accessible names.
   - Card `min-width` is checked so no slot forces overflow.

6. **Dialogs: a wide variant and two-column bodies.**
   - `Dialog` gets a `wide` prop. In short landscape it widens up to `min(96vw, 60rem)`, and the title and actions become slimmer, with the actions in a side column as the fullscreen scanner already does.
   - The settings, claim review and paper card forms use a CSS grid that becomes two columns in short landscape.

7. **Host game box in short landscape.**
   - `GameSection` already has a controls column on wide screens. The same column layout is enabled in short landscape, with the view sized by height (drum and ball at about 55% of the box height).
   - The card selection action bar drops `position: sticky` there.
   - In portrait, the stage height becomes content-driven (`aspect-ratio` of the drum and ball row) instead of a fixed minimum, removing the empty bands.

8. **Fullscreen through a port.**
   - Port: `Fullscreen { readonly available: boolean; readonly active: boolean; toggle(): Promise<void>; onChange(listener): () => void }` in `application/ports.ts`.
   - Adapter: `BrowserFullscreen` uses `document.fullscreenEnabled`, `requestFullscreen` and `exitFullscreen` with the webkit-prefixed fallbacks of older Android WebViews, listens to `fullscreenchange`, and swallows rejected requests.
   - A reusable `FullscreenButton.svelte` reads the port from the services, mirrors `active` in `$state`, and is rendered in `RoleScreen` before the role's own tools, so every role gets it once.
   - New pixel icons `fullscreen` and `fullscreen-exit` are drawn in `pixel-icons.ts` in the existing own-art style.
   - Tests and the sandbox use a fake whose availability can be switched.
   - Alternative considered: calling the DOM API directly in the component. Rejected: it breaks the hexagonal rule and is hard to test in jsdom.

9. **Display: minimal, scoped fixes.**
   - Prize table text uses `clamp()` with `vw`, so it scales on TVs.
   - Name cells get `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`.
   - At about 1024×768, the board column gets a larger share of the width.
   - An `@media (orientation: portrait)` block stacks the draw view, uses two player columns, and lets winner cards wrap.

## Risks / Trade-offs

- **The literal query is repeated in many files and could drift.** Mitigation: one documented token comment, plus a grep check in the review task.
- **A fixed rail and floating bars could overlap on unusual sizes,** such as foldables. Mitigation: anchor floating elements with the same CSS variables (`--rail-width`, `--dock-height`) that the screens already measure.
- **Icon-only actions are less discoverable.** Mitigation: they keep `title` tooltips and accessible names, and the labels return on wider screens.
- **Card columns change the size of the cards between views.** Mitigation: a minimum card width that keeps numbers tappable, at least the existing touch target.
- **Fullscreen is refused by some embedded browsers.** Mitigation: the button hides when unsupported and a refused request changes nothing.

## Migration Plan

Frontend only, deployed with the next GitHub Pages build. Rollback is reverting the change. No stored data changes.

## Open Questions

- Exact minimum card widths and stage column widths will be tuned during implementation against the sandbox, then refined in the user's manual review.
