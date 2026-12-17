# Proposal

## Why

The server is complete, but nobody can play yet: there is no frontend. Every screen to come (the TV display, the host controller and the player phone) needs the same base. That base is the connection to the server, the session state kept in sync with it, entering a session with the right role, translations and a way to publish the site. Building it once, before any role screen, keeps those screens small and consistent.

## What Changes

- A Svelte 5 + Vite + TypeScript application in `web/`, built as a static site that talks to a separately hosted server whose URL is set at build time.
- A server connection layer behind ports:
  - an HTTP client for creating and joining sessions;
  - a WebSocket client that authenticates with the device token, sends commands with request ids and resolves their replies;
  - automatic reconnection.
- A session state model built from the server's snapshot and kept current by applying every protocol event. Probability updates are included. A new snapshot replaces the state whenever the server sends one (reconnection or resync).
- Session entry screens:
  - create a session as host;
  - join as a player with a nickname or a link code;
  - join as a display or as a host controller.

  A join link can carry the game code so it is filled in.
- Device tokens are kept in the browser, so reopening the site resumes the session with the same role. A revoked or unknown token sends the device back to the entry screen.
- Routing by role to one screen shell each for display, host and player. The shell shows the game code, connection status and language. Each role's real content comes in later changes.
- The interface is in Spanish and English using Paraglide JS (inlang): Spanish by default, English when the browser prefers it, and a language switcher. Server error codes are shown as translated messages.
- A set of reusable base components (button, text field, number field, panel, dialog, status badge, error message) with the project's own look, which works without the licensed asset kit. When the kit is present locally, the build uses its symbol sprites (not its button images, which have English text drawn in them). The kit is never part of the repository.
- A GitHub Actions workflow that checks and builds the site and publishes it to GitHub Pages, without the asset kit.

## Capabilities

### New Capabilities
- `web/server-connection`: server URL configuration, HTTP session requests, the authenticated WebSocket connection, command requests and replies, and reconnection.
- `web/session-state`: the client-side session state built from snapshots and events, including probabilities and resync.
- `web/session-entry`: creating and joining sessions by role, join links, token persistence, resuming, leaving a stored session and routing each role to its screen.
- `web/localization`: Spanish and English interface texts, language selection and translated error messages.
- `web/appearance`: base components with the project's own look and optional use of the locally available asset kit.
- `web/publishing`: building the static site and publishing it to GitHub Pages.

### Modified Capabilities
- `server/realtime-protocol`: linking a device with a link code is broadcast as a new event, so displays and hosts see the player as linked and the used code disappears without waiting for a resync. The protocol version increases to 3.

## Impact

- New `web/` application: `package.json`, Vite, Svelte and TypeScript configuration, Paraglide messages and source code. The generated protocol types in `web/src/lib/protocol/` are used as they are.
- New dependencies (npm): `svelte`, `vite`, `@sveltejs/vite-plugin-svelte`, `typescript`, `svelte-check`, `@inlang/paraglide-js`. Tests later add `vitest`.
- New `.github/workflows/` for GitHub Pages. The repository must have Pages enabled with GitHub Actions as its source.
- `.gitignore` gains `web/node_modules` and `web/dist`. The asset kit stays ignored.
- README gains frontend instructions (development, server URL, optional asset kit, publishing).
- Rust crates:
  - `bingo-protocol` gains the `PlayerLinked` event and `PROTOCOL_VERSION` 3. `export-types` also writes `protocolVersion.ts`.
  - `bingo-application` emits the event when a link code is used.
  - The server's default `ALLOWED_ORIGINS` moves to the dev server port, `http://localhost:7069`.
