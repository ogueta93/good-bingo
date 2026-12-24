# Design

## Context

The audit confirmed each problem by measurement or reproduction. The transport itself is sound: the site only opens `wss://` when the server address is HTTPS, tokens travel in the first message rather than the URL, foreign origins are refused, and only token hashes are stored. A user can always read their own socket in the browser console, so privacy means not sending what a role must not know.

## Goals / Non-Goals

**Goals:** fix what the audit found worth fixing, with small, local changes.

**Non-Goals:** new features, restructuring, deployment (its own change).

## Decisions

### Limits
- The series cap lives in the domain (`CardPool::add_series` checks the resulting total), so it covers creation, adding and replay. With 100 series generation takes under 0.1 s, so creation keeps the directory lock.
- One sliding-window limiter by address serves both failed joins (10 per minute) and creations (20 per hour).
- With `TRUST_PROXY_HEADERS`, the client address is the last entry of the last `X-Forwarded-For` header: the one the nearest proxy appended. A chain of several proxies is not supported.
- Closing the oldest of 11 connections, rather than refusing the new one, never locks out a real user whose old sockets have not been detected as dead yet.

### Verdicts
`ClaimView.correct` becomes optional. Notices gain an audience for everyone except hosts, so a submitted claim is sent twice: with verdict to hosts, without to the rest. Snapshots build claims for the role that asks.

### Heartbeat
Browsers answer protocol pings but scripts cannot see them, so the relay sends both a WebSocket ping (to detect dead devices) and a `heartbeat` message (so the web app can detect a dead server) every 25 s. The web app's watchdog is reset by any message.

### Restoring
Sessions load one by one. The version is read before decoding the full record, so old sessions with unknown commands are discarded instead of failing. An unreadable current session stays stored for diagnosis.

### Statistics
`player_highlights` receives the already computed statistics.

## Risks / Trade-offs

- Sessions stored before this change are discarded on the next start.
- A host who creates a session and leaves for more than 2 hours before anyone joins has to create it again.

## Migration Plan

Deploy server and web together (the protocol version forces the reload).

## Open Questions

None.
