# Design

## Context

- **The kit:** `lottery-keno-kit-32-pro` (see `README.txt` in the kit) has 84 RGBA PNGs at native size, plus x2/x4 copies and sheets:
  - pieces are 32×32 symbols, 48×20 buttons with hover/pressed/disabled files, 64×28 HUD panels, 80×96 drum, 48×96 payout panel and 128×96 keno table;
  - there are three 5- or 4-frame animation strips;
  - the palette is Endesga 32, with 1 px outlines and no anti-aliasing.
- **Pieces with baked English text:**
  - buttons `btn_buy`, `btn_claim`, `btn_clear`, `btn_draw`, `btn_pick`, `btn_play` and `btn_quick`, in all their states;
  - HUD panels `hud_match`, `hud_picks` and `hud_prize`;
  - `main_payout_panel`: the PAYS sign plus a HIT/WIN table with numbers;
  - `main_lottery_drum` and its lights frame: the LOTTO sign;
  - `main_keno_table`: the KENO title plus a 1–80 grid;
  - `anim_ticket_scratch` and the `sym_scratch_card` symbol: CASH text.
- **The text sits on flat plates.** Pixel art has no gradients within a row of a plate, so the plate color of each row can be read from a text-free column of that row.
- **The current web code:**
  - `adapters/asset-kit.ts` globs `$kit/Sprites_x4/sym_*.png`, and `KitIcon` and `Ball` use it;
  - `$kit` is aliased to the kit folder, or to an empty folder when `VITE_ASSET_KIT=off`;
  - styles live in `ui/styles/tokens.css`, which already uses Endesga 32 colors, and `global.css` has a fluid root font size;
  - components already isolate every visual decision, so restyling them restyles the screens.
- **Constraints:**
  - the license forbids redistributing the assets, modified or not, and training AI on them;
  - the Pages workflow builds without the kit;
  - CSP is `default-src 'self'` and `img-src 'self' data:`, so local fonts and images are allowed.

## Goals / Non-Goals

**Goals:**
- One set of components that draws either kit images or their CSS equivalent, so screens never know which look is active.
- A repeatable, reviewable derivation of the textless pieces: coordinates in the repo, pixels only on the developer's disk.
- Pixel-exact rendering at every screen size, with text that still grows with the user's text size.

**Non-Goals:**
- The display and player screens themselves. They are later changes and will reuse these components.
- Kit pieces that only make sense in keno or scratch cards:
  - the keno grid, of which only its frame is used;
  - the scratch card and its animation;
  - the `hud_digits_strip`, because counters need characters it lacks, such as "/" and "€".
- Sound.
- Theme switching at runtime. The look is decided by what the build contains.

## Decisions

### 1. Derive textless pieces in a Vite plugin from a region map

`web/build/kit-pieces.ts` is a Vite plugin next to the CSP plugin. On `buildStart`, when the kit folder exists and the kit is not turned off, it reads each piece listed in `web/build/kit-text-regions.json` from the kit's native `Sprites/` folder with `pngjs`. It then:
1. erases the listed text rectangles;
2. writes the result to `web/.kit-pieces/<name>.png`, a folder ignored by git.

A piece is regenerated when its source file's size or modification time differs from a small manifest stored in that same folder.

Each region entry has:
- `rect`: x, y, width and height in native pixels;
- `sample`: the column, left or right of the text, whose pixel in each row gives that row's plate color.

Filling row by row keeps the plate's horizontal bands, such as highlight and shadow rows and the payout table's stripes, which a single fill color would flatten. Where a plate needs a fully custom fill, such as the payout panel's table, an entry can list several rectangles with their own sample columns.

- *Alternative: erase by hand once and keep the images on disk.* Not reproducible, and it invites committing them by mistake.
- *Alternative: erase at runtime in a canvas.* It ships the original text images to the browser and costs work on every load.
- *Alternative: CSS overlays covering the text.* They break on hover and pressed sprites, and at scales where the cover misaligns.

### 2. Native-size images scaled by CSS at a whole-number pixel size

All kit images, derived or not, are imported from native size, `Sprites/` and `.kit-pieces/`, never from `Sprites_x4`. They are drawn with `image-rendering: pixelated` at `calc(native × var(--px))`.

`--px` is a whole number of CSS pixels set by width breakpoints:
- 2 on phones;
- 3 from tablets;
- 4 from 1440 px wide, so a 1920×1080 TV gets 4.

Text inside kit frames stays in `rem`, so it follows the fluid root size and the user's text size. Frames grow around the text instead of the text shrinking into the frame.

- *Alternative: scale with the root font.* That gives fractional scales and blurry or uneven pixels.

### 3. Stretchable frames with `border-image`

Buttons, HUD panels, the payout panel and the keno-table frame are drawn with CSS `border-image`:
- `border-image-slice` is in native pixels and keeps the corners and decorations, such as the button's round icon on the left cap;
- `border-image-width` is the slice times `--px`;
- the plain middle stretches with `fill`.

Each stretchable piece declares its slice in a typed table in the adapter. A button's `:hover`, `:active` and `:disabled` states swap the border image to the matching derived file of the same size. That works because the kit guarantees state files share dimensions.

- *Alternative: separate left, middle and right images.* More files, more elements and the same result.

### 4. One `KitFrame` behind every framed component

A new `KitFrame` component takes a `piece` name and renders a box with:
- that piece's `border-image` when the adapter has it;
- otherwise a CSS frame: `clip-path` with stepped corners at `--px`, a 1 px-scaled outline, an inset top-left highlight and a bottom shadow, in the piece's palette colors from a typed tone table.

`Button`, `Panel`, `Dialog`, `TabBar`, `StatusBadge`, the HUD counter and the payout panel all compose `KitFrame`, so the kit/no-kit decision is made in one place. Screens only pick semantic variants.

Button variants map to kit buttons by meaning:

| Variant | Kit button | Used for |
| --- | --- | --- |
| primary | `btn_draw` (green) | main action of a section |
| claim | `btn_claim` (orange) | claims and pending attention |
| secondary | `btn_buy` (gray) | secondary actions |
| danger | `btn_play` (red) | destructive actions |
| info | `btn_quick` (blue) | links and sharing |

Panels use the HUD panels by tone:
- `hud_match`: green header band;
- `hud_picks`: blue;
- `hud_prize`: red.

In each, the title is written in the header band.

### 5. Text colors chosen for contrast, not copied from the kit

The kit writes white text with a dark outline. Our labels use the ink color, dark or white, that reaches at least 4.5:1 against each plate's main color. The pair is declared per tone in the tokens, so the CSS fallback uses the same pairs.

The green (#3e8948) and red (#e43b44) plates reach at most 4.31:1 with either ink. On those two tones the label is white with a one-pixel dark outline, as in the kit. The text then touches #181425, which gives 17:1.

### 6. Pixel font: Pixelify Sans via Fontsource

`@fontsource/pixelify-sans` (OFL-1.1) is bundled by Vite and served from the site. It is used for headings, buttons, ball numbers, counters and amounts through a `--font-pixel` token. Body text keeps `--font-body`.

The first implementation task checks that it covers á é í ó ú ü ñ ¿ ¡ € º. If not, the fallback candidate is Silkscreen (OFL), also on Fontsource.

### 7. Adapter API and fallbacks

`adapters/asset-kit.ts` exposes `kitPiece(name)`, which returns a URL or undefined, and `kitFrame(name)`, which returns the URL plus slice data. Names are typed unions of the pieces the UI uses, so a typo is a compile error.

Lookups glob both `$kit/Sprites/*.png`, for pieces without text, and `$kitPieces/*.png`, for derived pieces. Pieces with baked text are never globbed from `$kit`, only from `$kitPieces`, so an original with text cannot be shown by mistake. Both aliases point to an empty folder when the kit is absent or turned off.

### 8. Drum, last ball and animations

- **Entry screen:** shows the large drum, derived without LOTTO. On wide screens it sits beside the forms; on phones it sits above them, scaled 1×–2×. Its lights frame alternates slowly.
- **Host game section:**
  - phones show the small `anim_drum_spin` next to the last ball, to keep the draw controls above the fold;
  - tablets and larger screens show the large drum.
- **While drawing:** while a draw command is in flight, the spin strip plays.
- **A new last ball:** it plays `anim_ball_roll` once, then shows the ball sprite with its number in the pixel font.

All animations are CSS `steps()` animations over the strips and are disabled under `prefers-reduced-motion: reduce`. Without the kit, the drum is omitted and the CSS ball appears without animation.

### 9. Money, cards and counters

- **Amounts:**
  - a `MoneyIcon` (`cur_coin`) sits before owed amounts;
  - `sym_money_bag` marks the pool;
  - prizes are shown inside the payout panel, with one row per payout plus the host share.
- **Cards:**
  - `sym_ticket` marks card counts;
  - `sym_ticket_winner` marks winning cards in results;
  - `sym_pick_marker` is the mark on digital cards.
- **Counters** (balls drawn, cards in play) use the HUD counter on a HUD panel tone.

Without the kit, these icons are omitted. Their meaning is always in the text, so nothing is lost.

## Risks / Trade-offs

- [The erasure leaves stray pixels where text touched the plate's outline] → Every derived piece is checked visually at x4 during implementation. Regions are adjusted in the JSON, and only coordinates change in the repo.
- [Kit buttons at 20 px high × 2 = 40 px are under the 44 px target] → Buttons stretch vertically through `border-image` too. The minimum height is the touch target, and the slice keeps top and bottom edges intact.
- [Stretched plates look flat when very wide] → Long labels are limited by layout (buttons wrap to full width on phones). It matches the kit's own flat plates.
- [Pixel font hurts reading of long text] → Restricted to short texts by design. Body and hints keep the readable font.
- [Two looks to maintain] → Both come from the same components and tone tables. The CSS look is the one exercised by tests and the public build; kit mode is verified manually and by adapter-mocked tests.
- [Bundle grows with the font] → Only the Latin subsets are imported. Images are not bundled in public builds.
- [Kit license] → Derived files live only in an ignored folder. The plugin never runs in CI because the kit is absent, and README and specs state the rules.

## Migration Plan

Visual only. Existing screens keep their behavior and texts. Rollback is reverting the change. Local developers with the kit get the derived pieces on their next `npm run dev` or `npm run build`, with no extra step.
