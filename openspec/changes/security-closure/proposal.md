# Proposal

## Why

The audit left some security risks open: nothing forces a deployment to use HTTPS, which is what encrypts the WebSocket; the compose file publishes the server unencrypted; host and link codes are readable in the database file; and one device can flood a session with commands, one address can hold many unidentified connections, and many addresses can fill the server with sessions.

## What Changes

- **Encryption in transit**
  - The server refuses to start with an `http://` origin that is not the same machine, unless `ALLOW_INSECURE_HTTP=true` is set for a home network. The site refuses to build for an `http://` server in the same cases (`VITE_ALLOW_INSECURE_HTTP=true`).
  - The compose file includes a Caddy proxy that obtains the certificate, redirects to HTTPS and is the only thing reachable from outside. The server's own port is published only to the same machine.
  - **BREAKING** for deployments: outside the container the server listens only on the same machine by default.
- **Encryption at rest**: with `STORAGE_KEY` set (required by the compose file), every stored record is encrypted. The database file is readable only by its owner.
- **Abuse limits**
  - Commands per device: bursts of 100, then 5 per second.
  - Unidentified connections: 50 per address and 1,000 in total.
  - When the server is full, a new session takes the place of an abandoned one.
- The containers run without extra privileges and with a read-only file system.

Accepted: an attack from many addresses that keeps real connections open can only be stopped in front of the server, for example by Cloudflare.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server/operations`: secure origins, command and connection limits, room for new sessions, container deployment with HTTPS.
- `server/persistence`: encryption at rest.
- `web/publishing`: the site is only built for a secure server.

## Impact

- `bingo-server`: configuration, journal adapter, connection handling, actor. New dependencies `chacha20poly1305` and `base64`.
- `web/build`: server address check. `deployment/`: compose, Caddyfile, example environment. README sections on configuration, Docker, HTTPS and testing on a local network.
- No protocol or journal version change; sessions stored without encryption are still read.
