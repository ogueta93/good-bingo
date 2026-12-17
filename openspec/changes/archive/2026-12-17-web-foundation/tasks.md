# Tasks

## 1. Project setup

- [x] 1.1 Create the Vite + Svelte 5 + TypeScript project in `web/` (npm, `package-lock.json`, Node 24 in `engines` and `.nvmrc`, strict `tsconfig`, scripts `dev` and `preview` on port 7069 with `strictPort` (and the server default `ALLOWED_ORIGINS` moved to that port), `build`, `check` and `preview`, `base: './'`); add `web/node_modules` and `web/dist` to `.gitignore`; verify `npm run check` and `npm run build` succeed
- [x] 1.2 Create the folder layout `domain/`, `application/`, `adapters/`, `ui/` and the composition root `main.ts`, with the generated protocol types imported in place; verify `npm run check` succeeds
- [x] 1.3 Add Paraglide JS 3 (exact version, message-format plugin from npm) with `messages/es.json` and `messages/en.json`, `baseLocale` es and the strategy localStorage → preferredLanguage → baseLocale; verify a message renders in both languages in `npm run dev`

## 2. Domain

- [x] 2.1 Implement code normalization (trim, uppercase) and the stored access model (one entry per game code and role); verify `npm run check` succeeds
- [x] 2.2 Implement the session state projection: `applySnapshot` and an exhaustive `applyEvent` over every protocol event with immutable updates and an `assertNever` default; verify `npm run check` succeeds and that removing a case fails it
- [x] 2.3 Implement the probabilities rule (current game only, never older than the latest, cleared on game finished and next game opened); verify `npm run check` succeeds

## 3. Application

- [x] 3.1 Define the ports `SessionApi`, `RealtimeTransport`, `AccessStore`, `NetworkSignals` and `Timer`, and the failure type (server code or connection); verify `npm run check` succeeds
- [x] 3.2 Implement the create and join use cases (player with nickname or link code, display, host controller) that store the obtained access; verify `npm run check` succeeds
- [x] 3.3 Implement `SessionConnection`: hello and snapshot, the state machine, request ids with pending replies and a 10 s timeout, immediate failure while disconnected, reconnection waits of 1–30 s with reset and immediate retry on network or visibility signals, lost access and outdated endings, and leaving a device; expose state through `subscribe`; verify `npm run check` succeeds

## 4. Adapters

- [x] 4.1 Implement the build-time config (`VITE_SERVER_URL`, default `http://localhost:8080`, derived `ws`/`wss` URL) and the fetch `SessionApi` mapping error bodies to server codes and network failures to connection errors; verify `npm run check` succeeds
- [x] 4.2 Implement the browser WebSocket transport, the `localStorage` access store (`good-bingo.access.v1`, discards unreadable data) and the online and visibility signals; verify `npm run check` succeeds
- [x] 4.3 Add the build-only Vite plugin that injects the Content-Security-Policy meta tag with `connect-src` limited to the server origin; verify `npm run build` produces the tag in `dist/index.html`

## 5. Appearance and base components

- [x] 5.1 Define the design tokens (Endesga 32 palette with 4.5:1 text pairs, spacing, sizes, focus ring) and the global styles for 360 px phones to 1920×1080 TVs; verify in `npm run dev` at both sizes
- [x] 5.2 Implement the optional kit adapter (`$kit` alias, `server.fs.allow`, `import.meta.glob` over `Sprites_x4`, `VITE_ASSET_KIT=off`) and confirm that a build without the kit folder succeeds with no missing images; verify `npm run build` with and without the kit
- [x] 5.3 Implement `Button` (with an optional kit symbol icon), `TextField`, `NumberField`, `MoneyField` (locale decimal separator to cents), `Panel`, `Dialog`, `StatusBadge`, `LanguageSelector` and `ErrorMessage`, keyboard-usable with visible focus and 44 px targets; verify them on a temporary preview route in `npm run dev`

## 6. Localization wiring

- [x] 6.1 Implement the locale switch without reload (root `{#key}`), the remembered choice, and the money and percentage formatters; verify switching language keeps the WebSocket connected in `npm run dev`
- [x] 6.2 Write the total error-message map for every `ErrorCode` plus the connection error, in Spanish and English; verify `npm run check` fails when a code is missing

## 7. Screens and routing

- [x] 7.1 Implement the hash router with the routes entry, join link (game code, optional link code), display, host and player, and the Svelte binding of the application state through context; verify navigation and reload of each route in `npm run dev`
- [x] 7.2 Implement the entry screen: create session form, join as player (nickname or link code), display and host controller forms, translated errors, and the list of stored accesses to continue; verify each flow against a local server
- [x] 7.3 Implement the role screen shell for display, host and player (game code, connection status, language selector, leave this device) and the lost-access and outdated-site flows back to the entry screen; verify by removing a player and by restarting the server with devices connected

## 8. Publishing and documentation

- [x] 8.1 Add `.github/workflows/pages.yml` (fail without `vars.BINGO_SERVER_URL`, protocol types up to date via `export-types` and `git diff --exit-code`, `npm ci`, `npm run check`, build, upload and deploy to Pages, no reference to the kit); verify the workflow syntax with `actionlint` or a dry review and that the build command works locally with the variable set
- [x] 8.2 Document the frontend in the README (development, `VITE_SERVER_URL`, optional local asset kit, Pages setup with the repository variable and the server's `ALLOWED_ORIGINS`); verify the documented commands run as written

- [x] 8.3 Adapt the look to every screen size: viewport meta with `viewport-fit=cover` and `interactive-widget=resizes-content`, safe-area padding, fluid root font size with `clamp()`, dialogs limited to the screen height; verify in the browser at 320×568, 360×640, 412×915, 640×360, 915×412, 768×1024, 1024×768, 1280×800, 960×540, 1920×1080 and 3840×2160 that no screen scrolls horizontally

## 9. Human review

- [x] 9.1 Present the implementation for human review and obtain approval before starting group 10
- [x] 9.2 Add the `PlayerLinked` event (protocol, application notice, version 3, regenerated types, client projection) agreed in the review; verify `cargo clippy` and `npm run check` pass

## 10. Tests (after human approval)

- [x] 10.1 Add Vitest (`npm test`) and run it in the Pages workflow before the build; verify `npm test` runs
- [x] 10.2 Add a Rust test in `bingo-application` that writes golden transcripts (starting view, received events and final view for each role) to `web/tests/fixtures/`, and a Vitest test that replays them through the projection; verify both pass and that the workflow checks the fixtures are up to date
- [x] 10.3 Update the application and server tests for `PlayerLinked` and protocol version 3, and add tests for the domain (code normalization, stored accesses, probabilities rule) and for `SessionConnection` with a fake transport and fake timers (authentication, replies, timeout, disconnected sends, reconnection waits and reset, immediate retry, lost access, outdated site, leaving); verify `npm test` passes
- [x] 10.4 Add tests for the adapters (config URLs, `SessionApi` error mapping, access store with corrupt data) and for the localization (locale selection order, money formatting in both languages, complete error map); verify `npm test` passes
- [x] 10.5 Add component tests for the entry forms, join links, router and role shells (Testing Library), including keyboard use; verify `npm test` and `npm run check` pass

## Workflow follow-up

- After approval and green tests: commit on `feature/web-foundation`, merge into `develop` and then `main`, and archive the change with spec sync.
- After the first merge to `main`: enable Pages, set `BINGO_SERVER_URL` and update the server's `ALLOWED_ORIGINS`.
