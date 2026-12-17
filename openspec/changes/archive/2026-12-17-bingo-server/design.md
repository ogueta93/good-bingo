# Design

## Context

`crates/bingo-domain` holds the complete game rules with a single aggregate (`Session`), a `RandomSource` port and domain events, and no I/O. The frontend will be a static site on GitHub Pages, so the server is a separate process reached cross-origin over HTTPS and WebSocket. AGENTS.md requires SOLID, hexagonal architecture and minimal comments. See proposal.md for motivation and the specs for behavior.

## Goals / Non-Goals

**Goals:**
- Keep the domain untouched and free of serialization, async and I/O.
- An application layer testable without network or database.
- One self-contained binary plus a Docker image, configurable through environment variables.
- Deterministic recovery of sessions after a crash.

**Non-Goals:**
- Frontend code, photo recognition, a browser-only (WebRTC) mode.
- Horizontal scaling across several server instances: one process owns all sessions.
- Accounts or authentication beyond codes and device tokens.

## Decisions

### Crate layout
- `bingo-domain` (existing): unchanged.
- `bingo-protocol`: the application's data contract: commands, views, events, error codes and HTTP/WebSocket messages, as pure data with `serde` + `ts-rs`, plus the TypeScript export binary. No logic and no dependency on other project crates.
- `bingo-application`: use cases, access control, view projections and ports. Depends on `bingo-domain`, `bingo-protocol`, `thiserror`, `serde` and `sha2`. No tokio, no axum, no SQL. It consumes protocol commands and produces protocol views and events directly.
- `bingo-server`: binary with the driving adapters (HTTP, WebSocket) and driven adapters (SQLite journal, OS randomness, system clock, token generator), plus wiring and configuration.
- Alternative: one server crate with modules. Rejected because crate boundaries enforce that the application never imports infrastructure.
- Alternative: separate application view models mapped to protocol DTOs in the server. Rejected as pure duplication; the protocol crate is data only, so depending on it does not bring infrastructure into the application.

### Application service per session
`SessionService` wraps a domain `Session` together with the access data the domain does not know about: game code, host code, devices (role, token hash, player), nicknames, connection status, auto-draw state and last activity. It exposes synchronous methods that check the actor's role, execute the domain command, and return an `Applied` result with the domain events and the journal record to persist. Views (`PublicView`, `PlayerView`, `HostView`) are pure projections from the service state, so role filtering lives in one place.
- `SessionRegistry` (application) owns all services, assigns unique game codes, and indexes token hashes to `(session, device)`.

### Ports
- `RandomSource` (domain, reused).
- `CodeGenerator` and `TokenGenerator`: produce game codes, host codes and 128-bit tokens.
- `Clock`: current time for activity tracking, auto-draw and retention.
- `SessionJournal`: append a record, load all records of stored sessions, delete a session. Async-agnostic: the application only produces records; the server awaits the adapter.

### Concurrency: one actor per session
Each active session runs in its own tokio task that owns its `SessionService` and receives commands through a channel. Commands of one session are therefore applied strictly in order without locks, and sessions do not block each other. The actor keeps the outgoing channel of every connected device with its role and sends each device the events it may see. Auto-draw is a `sleep_until` branch in the same task's `select!`.
- Alternative: a global `Mutex<Registry>`. Rejected because a slow session (e.g. persisting) would stall all others.

### Durability: command journal with recorded nondeterminism
Every accepted command is stored as a journal record that contains everything nondeterministic it consumed: the random indices returned by `RandomSource`, generated codes, token hashes and timestamps. On startup, each session is rebuilt by replaying its records with a `ReplayRandom` that returns the recorded indices, which reproduces the exact same state because the domain is deterministic. Order inside the actor: execute in memory → append to the journal and await → send acceptance and broadcast. If the append fails, the actor discards its in-memory state, rebuilds it from the journal, and answers the command with a storage error, so memory never runs ahead of storage.
- Alternative: snapshotting the whole session as JSON. Rejected because it would require serialization and rehydration constructors inside the domain.
- Tokens are stored only as SHA-256 hashes, so a leaked database does not expose them. Host codes are stored in clear because hosts must be able to see them.

### Journal records with serde in the application
Journal records wrap the protocol commands plus the generated data (codes, token hashes) and derive `serde`, so the SQLite adapter stores them as JSON without a parallel set of DTOs. The domain stays free of `serde`.
- Alternative: DTOs in the adapter. Rejected as pure duplication of a private storage format.

### SQLite schema
- `sessions(game_code PRIMARY KEY, created_at)`.
- `journal(game_code, sequence, record JSON, PRIMARY KEY(game_code, sequence))`.
Status, activity and closing time are derived from the replayed records, so they are not stored twice.
`sqlx` with SQLite in WAL mode and embedded migrations. Deleting a session removes both.

### Cleanup
Every session actor checks every 5 minutes whether its `SessionService` is expired (inactive beyond the configured time with no connected devices, or closed beyond the retention time). An expired actor deletes its session from the journal, removes it from the registry and stops. The expiry rule lives in the application; the timer lives in the server.

### HTTP and WebSocket surface
- `POST /api/sessions`: create a session → game code, host code, host token.
- `POST /api/sessions/join`: `{ code, role, nickname?, hostCode? }` → device token. Failed attempts feed a per-address sliding window (10 per minute). The client address comes from the socket, or from `X-Forwarded-For` only when `TRUST_PROXY_HEADERS=true`.
- `GET /api/ws`: WebSocket. First message `hello { protocolVersion, token }`; then `command { requestId, command }` from the client and `accepted`, `rejected { code }`, `snapshot` and `event` from the server.
- `GET /health`.
Tokens travel in the message body, never in URLs, so they do not end up in proxy logs.

### Events after the initial snapshot
After `hello`, the device receives one `snapshot` with its role's view and then fine-grained `event` messages (ball drawn, card reserved, claim submitted…) mapped from domain events and filtered by role. Events are what the frontend animates; snapshots are only sent on connect and after a reconnection.
- Alternative: resend the full view after every command. Rejected because the pool listing can contain hundreds of cards and the frontend needs explicit events for animations anyway.

### Probabilities off the actor's critical path
After a draw or a resolved figure, the actor spawns the Monte Carlo estimation on a blocking thread with a sequence number, broadcasts the ball immediately, and sends the probabilities when they arrive, discarding results older than the latest ball.

### Protocol types for TypeScript
`bingo-protocol` derives `ts-rs` on every message type and ships an `export-types` binary that writes them to `web/src/lib/protocol/`. Running it is a documented step; the generated files are committed so the frontend can build without Rust.

### Configuration
Environment variables: `BIND_ADDRESS` (`0.0.0.0:8080`), `DATABASE_PATH` (`./data/bingo.sqlite`), `ALLOWED_ORIGINS` (comma separated, default `http://localhost:5173`), `INACTIVE_SESSION_HOURS` (6), `CLOSED_SESSION_RETENTION_HOURS` (24), `MAX_ACTIVE_SESSIONS` (100), `MAX_DEVICES_PER_SESSION` (200), `TRUST_PROXY_HEADERS` (false). Parsed once at startup into a typed config. `tracing` for logs with codes and tokens never included.

### Deployment
Docker files live under `deployment/`: a multi-stage `deployment/server/Dockerfile` (build with the Rust image, run on `debian:trixie-slim` as a non-root user) with its `Dockerfile.dockerignore`, built from the repository root as context, and `deployment/compose.yaml` with a named volume mounted at `/data` and the variables above. TLS is expected to be terminated by a reverse proxy (Caddy, Traefik, nginx) on the VPS, which the README documents.

## Risks / Trade-offs

- [Journal grows with every mark and draw] → a session has at most a few thousand records; cleanup deletes them; replay of a full session takes milliseconds.
- [Replay breaks if domain behavior changes between versions] → journal records carry a format version; a server upgrade that changes replay semantics must migrate or drop stored sessions, documented in the release notes.
- [Single process holds all sessions] → acceptable for home games; limits cap memory.
- [Codes guessable by brute force on a public server] → 6-character codes (~887 million combinations), unique per stored session, plus the failed-join rate limit; host actions need the separate 10+ character host code.
- [GitHub Pages is HTTPS, so the server must be HTTPS too (browsers block mixed content)] → documented reverse proxy setup.

## Migration Plan

New crates and binary; no existing deployment. Rollback is stopping the container; the SQLite volume can be deleted safely.
