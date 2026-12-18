# Proposal

## Why

The interface still depends on the licensed `lottery-keno-kit-32-pro` kit for buttons, frames, HUD counters, the payout panel, the tab bar and every icon. The kit cannot be redistributed, so the repository cannot be published with the look people actually see. The pieces made for this project (board, drum, balls, live standings) already look better than the kit. This change replaces every kit piece with the project's own pixel art in one consistent "neon night" casino style, and removes the kit from the build.

## What Changes

- New **neon night** look across every screen:
  - a dark night background;
  - pixel neon tubes in pink, cyan, gold, green and violet, with a soft glow;
  - chunky arcade buttons;
  - marquee bulbs on signs.
- Own pixel-art pieces, drawn as SVG generated in code and colored through CSS variables, replace the kit pieces:
  - neon frames for panels, dialogs, the tab bar, banners and badges;
  - arcade buttons with hover, pressed, busy and disabled states;
  - HUD counters as LED displays with the pixel digits;
  - a marquee payout panel;
  - pixel icons for coin, money bag, ticket, winning ticket, ball, card, board, scratch card and the card mark;
  - a neon dauber mark on cards.
- The board, drum, balls, live standings, pixel plates and toast move to the neon night palette.
- The pixel digits gain the characters needed for money and counters: `,` `.` `€` `/` `:` and `-`.
- **BREAKING (build):** the asset kit is no longer used:
  - the kit adapter and the kit frame and icon components are removed;
  - the build plugin that erased text from kit pieces, its text regions and the `$kit`/`$kitPieces` aliases are removed;
  - the `VITE_ASSET_KIT` setting is removed.

  Local builds and published builds look the same. The kit folder stays in `.gitignore` so it is never committed by mistake.
- The README describes the project's own art instead of the kit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/appearance`:
  - the look is the project's own neon night pixel art instead of the kit, with a single look for every build;
  - the base components lose the kit frame and gain the pixel icon;
  - the board, drum and balls follow the neon palette;
  - the pixel digits cover money and counters.
- `web/publishing`: the published site uses the same art as local builds, since there is no kit to leave out.
- `web/asset-kit`: retired. Every requirement is removed because the site no longer reads the kit.

## Impact

- **Frontend:**
  - every base component that used the kit: Button, ActionButton, Panel, HudCounter, PayoutPanel, SegmentedControl, StatusBadge, TabBar, MoneyIcon and CardGrid;
  - the screens that render kit icons directly: InviteView, WinningCards, ClaimAnnouncement, ClaimBanner, FigureBanner, PlayersSection, PlayerDetail, SessionTotals and OwnCard;
  - the tokens and global styles.
- **Build:** `vite.config.ts`, `web/build/kit-pieces.ts`, `web/build/kit-text-eraser.ts` and `web/build/kit-text-regions.json`.
- **Tests:** the kit-look tests are removed. The CSS-look and component tests become tests of the single own look.
- **No server or protocol change.**
