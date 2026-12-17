# Tasks

## 1. Workspace setup

- [x] 1.1 Create `crates/bingo-application`, `crates/bingo-protocol` and `crates/bingo-server` with their dependencies declared in the workspace; verify `cargo check --workspace` succeeds

## 2. Application ports and access model

- [x] 2.1 Define the ports `CodeGenerator`, `TokenGenerator`, `Clock` and the journal record types (with format version and recorded randomness, codes, token hashes and timestamps); verify `cargo check` succeeds
- [x] 2.2 Implement access values: `GameCode` and `HostCode` (alphabet without 0, O, 1, I, L; case-insensitive parsing), `DeviceToken` and its SHA-256 `TokenHash`, `Nickname` (1–20 characters after trimming), `Role` and `Device`; verify `cargo check` succeeds
- [x] 2.3 Implement `RecordingRandom` and `ReplayRandom` over the domain `RandomSource`; verify `cargo check` succeeds

## 3. Session service

- [x] 3.1 Implement `SessionService` creation and joining as display, player (unique nickname, case-insensitive) and host controller, with uniform invalid code errors and host code regeneration that revokes other host devices; verify `cargo check` succeeds
- [x] 3.2 Implement role-checked command execution for every host and player command in the `server/realtime-protocol` spec, returning domain events and the journal record; verify `cargo check` succeeds
- [x] 3.3 Implement auto-draw state (interval 3–60 s, next draw time, suspended while paused, off at game end, drum empty and new game) and the tick that draws when due; verify `cargo check` succeeds
- [x] 3.4 Implement connection status tracking and last activity time; verify `cargo check` succeeds
- [x] 3.5 Implement `PublicView`, `PlayerView` and `HostView` projections and per-role event filtering; verify `cargo check` succeeds
- [x] 3.6 Implement replay of a session from its journal records; verify `cargo check` succeeds

## 4. Session registry

- [x] 4.1 Implement `SessionRegistry` with unique game codes, token hash index and maximum active sessions, plus the devices-per-session limit and the expiry rule (inactive without devices, or closed beyond retention) in `SessionService`; verify `cargo check` succeeds

## 5. Protocol crate

- [x] 5.1 Define client messages (`hello`, `command` with request id and every command) and server messages (`snapshot`, `event`, `accepted`, `rejected` with stable error codes, probabilities) with `serde` and `ts-rs`, plus the protocol version constant; verify `cargo check` succeeds
- [x] 5.2 Add the `export-types` binary writing TypeScript types to `web/src/lib/protocol/`, run it and commit the generated files; verify the files exist and the binary runs

## 6. Server adapters

- [x] 6.1 Implement environment configuration with defaults and startup errors naming the invalid variable; verify `cargo check` succeeds
- [x] 6.2 Implement adapters: OS randomness, system clock, code and token generators; verify `cargo check` succeeds
- [x] 6.3 Implement the SQLite journal with `sqlx` (WAL mode, embedded migrations, append, load all, delete session); verify `cargo check` succeeds
- [x] 6.4 Implement the session actor: ordered command handling, append before acceptance, rebuild on storage failure, per-device outgoing channels, auto-draw timer, probabilities on a blocking thread with stale results discarded; verify `cargo check` succeeds
- [x] 6.5 Implement HTTP routes (create, join with per-address failed-attempt limit, health) and the WebSocket handler (hello with version and token within 10 s, 64 KB limit, malformed message errors, snapshot then events); verify `cargo check` succeeds
- [x] 6.6 Implement CORS and WebSocket origin checks from `ALLOWED_ORIGINS`; verify `cargo check` succeeds
- [x] 6.7 Implement startup restore from the journal and the periodic cleanup task; verify `cargo check` succeeds
- [x] 6.8 Ensure logs never include host codes or tokens; verify by reviewing every `tracing` call site
- [x] 6.9 Run `cargo fmt --check` and `cargo clippy --workspace --all-targets -- -D warnings` with no warnings, and start the server locally to confirm it boots with default configuration

## 7. Deployment

- [x] 7.1 Add under `deployment/` the multi-stage `server/Dockerfile`, its `Dockerfile.dockerignore` and `compose.yaml` with the `/data` volume and environment variables; verify `docker compose build` succeeds
- [x] 7.2 Document configuration, Docker deployment and the reverse proxy requirement for HTTPS in the README; verify the documented commands match the files

## 8. Human review

- [x] 8.1 Present the implementation for human review and obtain approval before starting group 9

## 9. Tests (after human approval)

- [x] 9.1 Add unit tests for access values, `RecordingRandom`/`ReplayRandom` and journal records; verify `cargo test` passes
- [x] 9.2 Add unit tests for every `server/session-access` scenario at the application level; verify `cargo test` passes
- [x] 9.3 Add unit tests for role permissions, command replies, view privacy and event filtering from `server/realtime-protocol`; verify `cargo test` passes
- [x] 9.4 Add unit tests for every `server/auto-draw` scenario using a fake clock; verify `cargo test` passes
- [x] 9.5 Add tests for `server/persistence`: replay reproduces state exactly (property test over random command sequences), restore after restart with an SQLite file, storage failure rebuild, and cleanup of inactive and closed sessions; verify `cargo test` passes
- [x] 9.6 Add tests for `server/operations`: configuration parsing and errors, server full, devices limit, oversized message, origin checks, health endpoint; verify `cargo test` passes
- [x] 9.7 Add an end-to-end test that starts the server, creates a session, joins a display, two players and a second host device over HTTP and WebSocket, plays a game to the bingo, restarts the server and reconnects every device; verify `cargo test --workspace` passes

## Workflow follow-up

- Merge `feature/bingo-server` into `develop`, then `develop` into `main`.
- Archive the change with the OpenSpec archive workflow.
