# Proposal

## Why

The licensed pixel-art kit (`lottery-keno-kit-32-pro`) is now meant to be the heart of the game's look: the app should feel like a bingo hall built from the kit's drum, balls, chips, panels and buttons. Today the app looks like a neutral dark interface with a few kit symbols sprinkled in. Many of the most characteristic kit pieces are unused because they carry English text drawn into them. Now that the host controller exists, this is the moment to redesign every screen around the kit, before the display and player screens are built on the current look.

## What Changes

- **BREAKING (look):** the interface is designed around the asset kit instead of an own style with optional sprites. Every screen uses a pixel-art HUD in the kit's style:
  - the Endesga 32 palette;
  - framed panels with a one-pixel outline and light from the top-left;
  - nearest-neighbour drawing at whole-number scales.
- Kit pieces are used on every existing screen:
  - the entry screen;
  - the role shell;
  - the host controller;
  - the display and player placeholders.

  Pieces include the lottery drum with its lights, the payout panel, the balls, HUD counters, buttons with their hover, pressed and disabled states, chips and coins for money, tickets for cards, and the ball-roll and drum-spin animations.
- **Pieces without baked text.** Kit pieces that have English text drawn into them are recreated without the text, keeping their drawing and colors. The app then writes the translated text on top. These pieces are:
  - the buttons BUY, CLAIM, CLEAR, DRAW, PICK, PLAY and QUICK;
  - the HUD panels MATCH, PICKS and PRIZE;
  - the payout panel's PAYS sign and its table;
  - the drum's LOTTO sign;
  - the keno table's KENO title and number grid.

  Their frames stretch to fit translated labels of any length.
- **Derived images stay local.** The textless pieces are modified kit assets, so a script in the repository generates them from the local kit folder at build time into an ignored folder. They are never committed or published by the automated build.
- **Pixel font.** A pixel font under the SIL Open Font License is bundled for titles, buttons, ball numbers and counters. Body text keeps a readable font.
- **Look without the kit.** The public build never has the kit, so the same HUD is drawn with CSS and the pixel font:
  - frames, colors and button shapes stay the same;
  - illustrations without a CSS equivalent, such as the drum, are left out without leaving gaps.
- **Animations** for a new ball and for drawing. They respect the reduced-motion preference.
- **Unchanged:** accessibility (contrast, focus, 44 px targets, keyboard) and the screen-size requirements (360 px phones to 1920×1080 TVs).

## Capabilities

### New Capabilities
- `web/asset-kit`: how the build finds the licensed kit, derives textless pieces from it, keeps every kit file and derivative out of the repository and the public build, and draws kit images pixel-exact.

### Modified Capabilities
- `web/appearance`:
  - the look becomes kit-first with a CSS fallback, replacing "Own look without the asset kit" and "Optional asset kit";
  - adds the pixel font, the HUD components among the base components, and animations with reduced motion.

## Impact

- `web/src/ui/styles/`: tokens and global styles move to the kit's HUD style, including a whole-number pixel scale per screen size and the pixel font.
- `web/src/ui/components/`:
  - `Button`, `Panel`, `Ball`, `NumberBoard`, `CardGrid`, `StatusBadge`, `TabBar` and `Dialog` are restyled;
  - new HUD components: kit frame, HUD counter, drum, payout panel and money icon.
- `web/src/ui/screens/`: the entry screen, role shell, host controller and summary placeholders are laid out around the kit pieces.
- `web/src/adapters/asset-kit.ts` and `web/vite.config.ts`: kit lookup extended from symbols to every piece, plus the derived textless pieces.
- `web/build/`: a Vite plugin and a region map that derive the textless pieces from the local kit into an ignored folder.
- **New dependencies:**
  - `pngjs` (MIT, development only) to read and write PNGs in the derivation script;
  - a Fontsource package for the pixel font (OFL).
- `README.md`: the asset kit section is rewritten.
- No server or protocol changes.
