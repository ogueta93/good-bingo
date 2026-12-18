# Tasks

## 1. Neon night tokens

- [x] 1.1 Define the neon tones (`--neon-<tone>`, `-deep`, `-glow` for pink, cyan, gold, green, violet, red and steel), the `.tone-<tone>` mapping to `--tone`/`--tone-deep`/`--tone-glow`, and the night background with its faint pixel grid in `tokens.css` and `global.css`.
- [x] 1.2 Move surfaces, text, focus ring, accent and danger tokens to the new palette, keeping 4.5:1 text contrast.

## 2. Pixel primitives

- [x] 2.1 Add the glyphs `,` `.` `€` `/` `:` `-` and space handling (including the narrow no-break space) to `pixel-digits.ts`, and add a pixel-font fallback in `PixelNumber` for characters without a glyph.
- [x] 2.2 Create `pixel-icons.ts` with the 12×12 sprites (coin, money bag, ticket, winning ticket, ball, card, board, scratch card, mark) and the `PixelIcon` component.
- [x] 2.3 Create `NeonFrame` (pixel tube outline, glow, sign and hollow variants, tones) to replace `KitFrame` and `PixelPlate`.

## 3. Base components

- [x] 3.1 Rebuild `Button` and `ActionButton` as arcade buttons: variants, hover, pressed, busy, disabled, optional icon.
- [x] 3.2 Rebuild `Panel`, `Dialog`, `TabBar`, `SegmentedControl`, `StatusBadge` and `Toast` on `NeonFrame`.
- [x] 3.3 Rebuild `HudCounter` as an LED counter with `PixelIcon` and `PixelNumber` values, and turn `MoneyIcon` into a coin `PixelIcon`.
- [x] 3.4 Rebuild `PayoutPanel` as the marquee sign with chasing bulbs.
- [x] 3.5 Replace the kit pick marker in `CardGrid` with the neon dauber mark, and restyle the cards and form fields to the palette.

## 4. Screens

- [x] 4.1 Replace every `KitIcon`/`KitFrame` use in InviteView, WinningCards, ClaimAnnouncement, ClaimBanner, FigureBanner, PlayersSection, PlayerDetail, SessionTotals, OwnCard, CreateSessionForm, Catalogue and GameSection.
- [x] 4.2 Move `LiveStandings` from `PixelPlate` to `NeonFrame` with neon podium badges, and delete `PixelPlate` and `pixel-plate.ts`.
- [x] 4.3 Review the entry, host, player and display screens for consistent spacing, tones and signs.

## 5. Re-themed art

- [x] 5.1 Set the neon decade colors for balls.
- [x] 5.2 Re-theme the board: cabinet, pink trim, cyan sign with glow, gold bulbs, glow on lit balls.
- [x] 5.3 Re-theme the drum: cyan rim, steel stand, violet base with a pink neon sign.

## 6. Remove the kit

- [x] 6.1 Delete the kit adapter, `KitFrame`, `KitIcon`, the kit-pieces build plugin, the text eraser and the text regions.
- [x] 6.2 Remove the kit branch, the aliases and the `fs.allow` entries from `vite.config.ts`, and `VITE_ASSET_KIT` everywhere.
- [x] 6.3 Replace the README "Asset kit" section with a short "Art" section about the project's own pixel art, the palette and the font licenses.
- [x] 6.4 Check that `grep -ri "kit" web/src web/build` finds nothing kit-related, and that a build with the kit folder present contains no kit file.

## 7. Visual review (before tests)

- [x] 7.1 Capture screenshots of the entry, host, player and display screens in every phase, on a phone, a tablet and a 1600×900 and 1920×1080 TV, plus GIFs of the draw, the board, the standings, the buttons and the toast, and share them for human approval.
- [x] 7.2 Check text contrast on every tone and the reduced-motion behaviour.

## 8. Tests (after human approval)

- [x] 8.1 Remove the `kit-look` and `asset-kit` tests, and turn `css-look` into tests of the single look: own pieces, no images from outside the site, same look in every build.
- [x] 8.2 Add component tests: `PixelIcon`, the `NeonFrame` tones, the `Button` states, `HudCounter` amounts in pixel digits with a readable text, the `PayoutPanel` marquee, the `CardGrid` dauber mark, and the new digit glyphs.
- [x] 8.3 Update existing tests that referenced kit pieces or `PixelPlate`.

  Verify `npm test` and `npm run check`.

## Workflow follow-up

- After approval and green tests: commit on `feature/own-pixel-art`, merge into `develop` and then `main`, and archive the change with spec sync. Rewrite the `web/appearance` Purpose by hand.
