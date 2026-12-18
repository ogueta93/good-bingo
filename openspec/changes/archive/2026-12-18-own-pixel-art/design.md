# Design

## Context

The look currently has two sources.

**Kit pieces**, used through `src/adapters/asset-kit.ts`, `KitFrame` and `KitIcon`:
- buttons and frames;
- HUD counters;
- the payout panel;
- tabs and badges;
- the icons `cur_coin`, `sym_money_bag`, `sym_ticket`, `sym_ticket_winner`, `sym_pick_marker`, `sym_scratch_card` and `sym_ball_blank`;
- the card pick marker.

`KitFrame` already has a CSS fallback (`frame-css`) for builds without the kit.

**The project's own art**, drawn as SVG in code:
- the ball (`ball-art.ts`), drum (`drum-art.ts`) and board (`board-art.ts`), built on `PixelRaster`;
- the pixel digits;
- the `PixelPlate` 9-slice plates used by the live standings.

Two constraints shape the approach:
- **Palette:** the current colors are a free public 32-color pixel palette.
- **Font:** the pixel font is Pixelify Sans, bundled from npm under the SIL Open Font License.

Neither comes from the kit and both can stay.

## Goals / Non-Goals

**Goals:**
- One neon night look, with every color coming from `tokens.css`.
- No kit code paths left. Pieces are either inline SVG generated in code or pure CSS.
- Whole-pixel rendering at the existing `--px` and `--art-px` scales.

**Non-Goals:**
- Changing layouts, flows or texts, apart from what a piece needs to fit.
- Light mode or user-selectable themes.
- Sound effects.

## Decisions

### 1. Tones as CSS custom properties

**Choice:** `tokens.css` defines each neon tone (pink, cyan, gold, green, violet, red and an unlit "steel") as three properties:
- `--neon-<tone>`: the bright tube core;
- `--neon-<tone>-deep`: the dark body;
- `--neon-<tone>-glow`: a translucent glow.

A `.tone-<tone>` class maps them onto generic `--tone`, `--tone-deep` and `--tone-glow` properties that every piece reads. The night background is a CSS gradient with a faint pixel grid made from repeating gradients; no image is used.

**Alternative considered:** a TypeScript palette module feeding generated SVG. It would split the palette between CSS and code, so it was rejected.

### 2. Neon frames drawn in CSS, not with border images

**Choice:** a `NeonFrame` component replaces `KitFrame` and `PixelPlate`.
- **Outline:** stacked `box-shadow`s with zero blur, offset by `var(--px)`. This gives notched pixel corners and a 1-pixel tube in `--tone` over a `--tone-deep` border.
- **Glow:** one extra blurred shadow in `--tone-glow`.
- **Sign variant:** adds a title strip.
- **Hollow variant:** lets the content keep its own surface.
- **Tone mapping from today's names:**

  | Old tone | New tone |
  |---|---|
  | green | green |
  | orange | gold |
  | gray | steel |
  | pink | pink |
  | blue | cyan |
  | red | red |
  | felt | green |
  | sign | violet |

**Alternative considered:** the `PixelPlate` approach, a 9-slice `border-image` from an SVG data URI. A data URI cannot read CSS variables, so its colors would have to be baked per tone, and it renders inconsistently across browsers. It is rejected; the standings move to `NeonFrame`.

### 3. Arcade buttons in CSS

**Choice:**
- **Shape:** a tone-colored face with a pixel bevel (inset shadows for light and shade) and a darker lip below it, made from a zero-blur shadow `var(--px) * 2` tall.
- **States:**
  - hover brightens the face and the glow;
  - `:active` moves the face down by the lip height and removes the lip;
  - disabled turns the face steel and drops the glow;
  - busy shows three pixel dots blinking in steps.
- **Icon:** an optional pixel icon, as with the kit buttons today.

**Variants:**

| Variant | Tone |
|---|---|
| primary | green |
| claim | gold |
| secondary | steel |
| danger | pink |
| info | cyan |

### 4. Pixel icons as inline SVG sprites

**Choice:**
- `pixel-icons.ts` holds 12×12 sprites as string rows. The keys are: outline, tone, deep, light, white.
- `PixelIcon` renders each sprite through `PixelRaster` as one path per key, with fills from `--tone`, `--tone-deep` and `color-mix`.
- **Icon set:** coin, money bag, ticket, winning ticket, ball, card, board, scratch card and mark.
- **Size:** icons scale by whole pixels with `--px` × the `--icon` factor.

`KitIcon` and `MoneyIcon` call sites switch to `PixelIcon`. `MoneyIcon` becomes a thin wrapper around the coin.

### 5. LED HUD counters with pixel digits

**Choice:**
- **Layout:** a counter is a `NeonFrame` with a label strip and a dark "LED" screen.
- **Value:** drawn with `PixelNumber` in `--tone`, with a glow.
- **New glyphs:** `pixel-digits.ts` gains `,` `.` `€` `/` `:` and `-`.
- **Spaces:** a space, including the narrow no-break space that `Intl` puts before `€`, renders as a gap.
- **Fallback:** characters without a glyph make `PixelNumber` fall back to the pixel font for the whole value, so nothing is lost.

### 6. Marquee payout panel and dauber mark

**Choice:**
- **Payout panel:** a gold `NeonFrame` sign. Its rim is a row of bulbs drawn with a repeating radial gradient, and its chase animates `background-position` in steps.
- **Card mark:** a pink pixel ring (the `mark` icon) over the number with `mix-blend-mode: screen`, so the digit stays readable. It replaces the kit pick marker in `CardGrid`.

### 7. Re-themed art

**Choice:**
- **Ball tones** (`DECADE_TONES`), saturated neon by decade:

  | Decade | Color |
  |---|---|
  | 1–9 | yellow |
  | 10s | cyan |
  | 20s | green |
  | 30s | violet |
  | 40s | red |
  | 50s | orange |
  | 60s | turquoise |
  | 70s | pink |
  | 80s and 90 | periwinkle |

  The ball's lighting layers are kept.
- **Board:**
  - a near-black cabinet;
  - a pink neon tube trim;
  - the "BINGO" sign and its stars drawn as a cyan tube with a glow filter;
  - gold bulbs;
  - lit balls get a soft glow in their own tone.
- **Drum:** a cyan rim, a steel stand, and a violet base with a pink neon sign.
- **Colors:** all of the above come from the existing `--board-*` and `--drum-*` properties, set from the tokens.

### 8. Removing the kit

**Removed:**
- `src/adapters/asset-kit.ts`, `KitFrame.svelte` and `KitIcon.svelte`;
- `build/kit-pieces.ts`, `build/kit-text-eraser.ts` and `build/kit-text-regions.json`;
- the `$kit` and `$kitPieces` aliases, the `fs.allow` entries and the kit branch in `vite.config.ts`;
- `VITE_ASSET_KIT`;
- the README "Asset kit" section;
- the `kit-look` and `asset-kit` tests.

**Kept:** `.gitignore` keeps ignoring `lottery-keno-kit-32-pro/` and `web/.kit-pieces/`.

**Specs:** the `web/asset-kit` spec is retired (`retire_capabilities: true`). At archive time, the `web/appearance` Purpose is rewritten by hand, because a delta cannot change it.

## Risks / Trade-offs

- **Many blurred shadows on a TV may cost frames.** Glow goes only on static frames and signs. Animated elements use `transform` and `opacity`, and their glow is a static layer.
- **Neon glow can lower perceived contrast.** Glow sits outside text; label colors are checked at 4.5:1 against the face during the visual review.
- **Some characters have no pixel glyph,** for example a currency other than the euro. `PixelNumber` falls back to the pixel font for that value.
- **The palette is new taste work.** Every color lives in tokens, so adjusting it after review is cheap.
