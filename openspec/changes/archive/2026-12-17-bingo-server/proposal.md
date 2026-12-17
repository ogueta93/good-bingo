# Proposal

## Why

The bingo domain exists but nothing can use it: there is no way to create a session, join it from a phone, show it on a TV or keep it alive if the server restarts. The frontend will be published as a static site on GitHub Pages, which cannot run code on a server, so a separate, self-hostable Rust server is needed to run sessions in real time for every device.

## What Changes

- Add an application layer that orchestrates domain sessions through use cases and ports (session store, randomness, codes and tokens, clock, event publishing), with no knowledge of HTTP, WebSocket or SQLite.
- Add a Rust server that exposes session creation over HTTP and real-time play over WebSocket, with JSON messages whose TypeScript types are generated from Rust for the future frontend.
- Introduce session access by device role:
  - **Display** (TV): read-only view, joins with the public game code.
  - **Host controller**: full control, joins with a private host code that is never shown on the display and can be regenerated.
  - **Player**: joins with the public game code and a nickname.
- Issue private device tokens so any device can reconnect after a reload or network drop and recover its role, player and cards.
- Send each role only the information it is allowed to see, and push state changes to every connected device after each command.
- Let the host draw balls manually or switch on automatic drawing at a configurable interval.
- Persist every accepted command to SQLite so active sessions are restored after a server restart, and automatically delete inactive and closed sessions after configurable retention times.
- Make the server configurable through environment variables (bind address, database path, allowed frontend origins, limits, retention), with a health endpoint, CORS for the GitHub Pages origin, and a Dockerfile plus compose file for any VPS.

## Capabilities

### New Capabilities

- `server/session-access`: session creation, public game code, private host code, device roles, device tokens, reconnection and host code regeneration.
- `server/realtime-protocol`: the WebSocket conversation, role-based views of the session, command handling, error replies and state broadcasting.
- `server/auto-draw`: manual and automatic ball drawing controlled by the host.
- `server/persistence`: durability of sessions across server restarts and automatic cleanup of inactive and closed sessions.
- `server/operations`: runtime configuration, resource limits, health endpoint, cross-origin access and container deployment.

### Modified Capabilities

None. The domain behavior in `bingo/*` is used as is.

## Impact

- New crates: `bingo-application`, `bingo-protocol` (message types and TypeScript generation) and `bingo-server` (binary with HTTP/WebSocket, SQLite, randomness and clock adapters).
- New dependencies in the server and protocol crates: `tokio`, `axum`, `tower-http`, `serde`, `serde_json`, `sqlx` (SQLite), `rand`, `ts-rs`, `tracing`. The domain crate stays dependency-free apart from `thiserror`.
- Generated TypeScript protocol types are written to `web/src/lib/protocol/`, ready for the frontend change.
- New `deployment/` directory with `compose.yaml` and the server image in `deployment/server/` (`Dockerfile` and its `Dockerfile.dockerignore`).
- Out of scope: the frontend itself, physical card photo recognition, and a serverless browser-only mode.
