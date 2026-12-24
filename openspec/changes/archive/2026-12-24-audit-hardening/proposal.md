# Proposal

## Why

The app is essentially finished, and an audit of its quality, security and performance (2026-12-24) found problems worth fixing before publishing it: one unauthenticated request can freeze the server, a card can be paid twice, one unreadable stored session stops the server from starting, players can read a claim's verdict in the browser console before the host resolves it, and the game music keeps playing under the awards gala.

## What Changes

- **Server protection**
  - A session's pool holds at most 100 series, counting the ones added later.
  - A client address can create at most 20 sessions per hour (configurable). A session that never had a player is deleted after 2 hours without connections instead of 6.
  - A device token keeps at most 10 open connections; the oldest one is closed when another opens.
  - The join limit counts only wrong codes, so a taken nickname no longer locks out everyone behind the same Wi-Fi, and behind a proxy it uses the address the proxy itself added, so clients cannot fake it.
  - SQLite is updated if the database library allows it.
- **Privacy of claims**: only host controllers receive the verdict of a waiting claim. **BREAKING** for the protocol.
- **Dead connections**: the server sends a periodic heartbeat, drops devices that stop answering, and the web app reconnects when heartbeats or replies stop arriving.
- **Correctness**
  - A second claim for a card whose claim for the same figure still waits is rejected.
  - A stored session that cannot be read is skipped at startup; the rest are restored. A session whose storage cannot be recovered stops instead of drawing on its own.
- **Performance**: statistics are computed once per view, balls are sent without the 40 ms network delay, win probabilities go only to displays, and the TV's recent-balls rack no longer re-lays out the page on every ball.
- **Web fixes**: music fades never leave a track playing, a paused voice clip does not block later calls, swiping between cards is not interrupted by unrelated events, the settings dialog always opens with current values, an unreadable photo shows a message. Unused code and messages are removed.

`PROTOCOL_VERSION` goes to 12 and `JOURNAL_VERSION` to 10 (stored sessions from older versions are discarded on start-up, as before).

Out of scope, left for the deployment change: mandatory HTTPS, the published 8080 port, orderly shutdown on `docker stop`. Not worth it now: splitting the bundle by role, splitting `service.rs`, relaxing the database's durability.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bingo/cards`: maximum number of series.
- `bingo/claims`: one waiting claim per card and figure.
- `server/operations`: creation and connection limits, client address behind a proxy.
- `server/persistence`: unreadable sessions, unused sessions, unrecoverable storage.
- `server/session-access`: what counts as a failed join.
- `server/realtime-protocol`: private verdicts, probabilities for displays only, heartbeat.
- `web/server-connection`: detecting a dead connection.
- `web/display-sound`: a stopped track never keeps playing.
- `web/paper-card-scan`: unreadable photos.
- `web/host-game-control`: settings open with current values.

## Impact

- Rust: all four crates, new environment variable `MAX_SESSIONS_PER_ADDRESS_HOUR`, possibly a newer `sqlx`.
- Web: connection, audio adapter, recent-balls rack, carousel, settings form, card scanner, generated types.
- Stored data: older journals are discarded on start-up.
