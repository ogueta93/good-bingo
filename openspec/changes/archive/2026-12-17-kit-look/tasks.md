# Tasks

## 1. Setup

- [x] 1.1 Add `pngjs` (exact version, dev dependency) and `@fontsource/pixelify-sans` (exact version); check that the font covers á é í ó ú ü ñ ¿ ¡ € º in Spanish and English text, switching to Silkscreen if it does not; verify `npm ci`, `npm run check` and `npm run build` succeed and note the bundle size
- [x] 1.2 Ignore `web/.kit-pieces/` in git and add the `$kitPieces` alias, pointing to an empty folder when the kit is absent or `VITE_ASSET_KIT=off`; verify `git status` shows no generated file after a build

## 2. Textless kit pieces

- [x] 2.1 Write `web/build/kit-pieces.ts`, a Vite plugin that reads `web/build/kit-text-regions.json`, erases each text rectangle row by row from the sample column, writes native-size PNGs to `web/.kit-pieces/` and regenerates a piece only when its source size or time changes; it does nothing without the kit; verify `npm run dev` and `npm run build` with and without the kit
- [x] 2.2 Map the text regions of the seven buttons and their hover, pressed and disabled states, and of the three HUD panels; verify each derived piece at x4 in the browser: no stray text pixel, outline and highlights intact
- [x] 2.3 Map the text regions of the drum and its lights frame (LOTTO), the payout panel (PAYS, header and table rows) and the keno table (KENO title and grid, keeping the frame); verify each derived piece at x4 in the browser

## 3. Kit adapter and pixel scale

- [x] 3.1 Extend `adapters/asset-kit.ts` with typed piece names, `kitPiece(name)` from `Sprites/` for text-free pieces and from `.kit-pieces/` for derived ones, and `kitFrame(name)` with each piece's `border-image` slice; never glob originals with text; verify `npm run check` succeeds
- [x] 3.2 Add the `--px` whole-number pixel scale (2 phones, 3 tablets, 4 from 1440 px), the `--font-pixel` token, tone tables (plate colors with their contrast-checked ink colors) and pixelated image rendering in `ui/styles`; verify the contrast of every tone pair is at least 4.5:1

## 4. HUD components

- [x] 4.1 Add `KitFrame`: kit `border-image` when the piece exists, otherwise the CSS frame with stepped corners, outline, highlight and shadow in the same tone; verify both looks in `npm run dev` with and without `VITE_ASSET_KIT=off`
- [x] 4.2 Rebuild `Button` on `KitFrame` with the primary, claim, secondary, danger and info variants mapped to kit buttons, hover/pressed/disabled pieces, busy state, 44 px minimum height and the pixel font; check `ActionButton` and every current button use; verify with mouse, touch emulation and keyboard in both looks
- [x] 4.3 Rebuild `Panel` (HUD panel tones with the title in the header band), `Dialog`, `TabBar` and `StatusBadge` on `KitFrame`; verify in both looks
- [x] 4.4 Add `HudCounter`, `MoneyIcon` (coin, money bag), the ticket icons, and the `PayoutPanel` (pool, line, bingo and host share rows, translated); restyle `Ball` (kit ball by decade, pixel-font number), `NumberBoard` (keno-table frame, 1–90 cells) and `CardGrid` (pick-marker marks); verify in both looks
- [x] 4.5 Add `Drum` (large drum with the lights frame alternating, small spin strip variant) and the ball-roll entrance for a new last ball, both disabled under reduced motion; verify in `npm run dev` with reduced motion on and off

## 5. Screens

- [x] 5.1 Entry screen and role shell: the drum beside or above the forms, role choices and forms in kit frames, the header as a HUD bar with the game code and status; verify at 360×640, 640×360, 768×1024, 1024×768 and 1920×1080 in both looks
- [x] 5.2 Host game section: the last ball with the drum (small on phones, large from tablets), HUD counters for balls and cards, the pool with the money bag, claims in claim-colored frames, the payout panel for settlements; keep draw, pause and the last ball above the fold at 360×640; verify a full game against the real server in both looks
- [x] 5.3 Host players, results and access sections, and the display and player summary placeholders, on the new components (coins for owed amounts, tickets for cards, winner tickets in results); verify in both looks
- [x] 5.4 Check every screen for keyboard use, visible focus, 44 px targets, no horizontal scrolling and text growth with the browser text size, in both looks; verify `npm run check` and `npm run build` with and without the kit, and that the build without the kit contains no kit file

## 6. Documentation

- [x] 6.1 Rewrite the README asset kit section: kit-first look, CSS look without it, how derived pieces are generated and why they never leave the machine, `VITE_ASSET_KIT=off`; verify the documented steps

## 7. Human review

- [x] 7.1 Present the new look for review with screenshots of each screen in both looks
- [x] 7.2 Apply the requested changes after review

## 8. Tests (after human approval)

- [x] 8.1 Derivation tests on synthetic PNGs made in the test (never kit files): row-by-row erasure from the sample column, untouched pixels outside regions, regeneration only when the source changes, no output without the kit; verify `npm test` passes
- [x] 8.2 Adapter tests: typed lookups, derived pieces preferred and originals with text never returned, empty results when the kit is off; verify `npm test` passes
- [x] 8.3 Component tests in both looks (adapter mocked for the kit look): `KitFrame`, `Button` variants and states, `Panel`, `HudCounter`, `PayoutPanel`, `Drum` and the ball entrance under reduced motion; update existing UI tests for the new markup; verify `npm test` and `npm run check` pass

## Workflow follow-up

- After approval and green tests: commit on `feature/kit-look`, merge into `develop` and then `main`, and archive the change with spec sync.
