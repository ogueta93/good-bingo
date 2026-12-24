# Design

## Context

Browsers block `ws://` from an HTTPS page except to the same machine, so requiring HTTPS origins guarantees that every remote browser connection is encrypted. The host must be able to see the host code again after a restart, so codes cannot be hashed like tokens; they must be encrypted.

## Goals / Non-Goals

**Goals:** a deployment that follows the README is encrypted in transit and at rest and cannot be cheaply abused.

**Non-Goals:** protection against someone who controls the running server, or against a large distributed attack.

## Decisions

- **Origins, not sockets, decide.** The server speaks plain HTTP to its proxy, so it cannot see TLS itself. Checking the configured origins at startup is simple and cannot be forged by a client.
- **Whole-record encryption** with XChaCha20-Poly1305 in the journal adapter, keeping the domain and application unaware. The key is the SHA-256 of `STORAGE_KEY` (at least 32 characters). The game code and sequence are authenticated, so records cannot be moved. Plain records are still read, so turning the key on keeps existing sessions. Losing or changing the key makes them unreadable, and they are skipped at startup.
- **Command budget** is a token bucket per device token in the session actor, so opening more connections does not help. Refused commands are answered with rate limited and never stored.
- **Making room** reuses the expiry rule with shorter times: 5 minutes without connections if no player ever joined, 1 hour otherwise. It only runs when the server is full, before taking the directory lock.
- **Caddy** in the compose file because it obtains and renews certificates by itself. Whoever has their own proxy starts only the server service and points the proxy to the port published on the same machine.

## Risks / Trade-offs

- The key lives on the same machine as the database: it protects copies and backups of the file, not a compromised server.
- On a full server, a session everybody left for more than an hour can be replaced by a new one.

## Migration Plan

Set `DOMAIN`, `ALLOWED_ORIGINS` and `STORAGE_KEY` before starting the new compose file.

## Open Questions

None.
