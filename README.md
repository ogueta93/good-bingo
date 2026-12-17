# good-bingo

## Server

The Rust server (`crates/bingo-server`) hosts the game sessions over HTTP and WebSocket and stores them in SQLite. The frontend is a static site served separately (for example from GitHub Pages) and talks to the server cross-origin.

### Configuration

The server is configured through environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `BIND_ADDRESS` | `0.0.0.0:8080` | Address and port the server listens on |
| `DATABASE_PATH` | `./data/bingo.sqlite` | SQLite database file, created if missing |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated frontend origins allowed for HTTP and WebSocket |
| `INACTIVE_SESSION_HOURS` | `6` | Hours without commands or connected devices before a session is deleted |
| `CLOSED_SESSION_RETENTION_HOURS` | `24` | Hours a closed session is kept before it is deleted |
| `MAX_ACTIVE_SESSIONS` | `100` | Maximum number of sessions at the same time |
| `MAX_DEVICES_PER_SESSION` | `200` | Maximum number of devices that can join one session |
| `TRUST_PROXY_HEADERS` | `false` | Use `X-Forwarded-For` as the client address (only behind a trusted reverse proxy) |
| `RUST_LOG` | `info` | Log level |

An invalid value stops the server at startup with an error naming the variable.

### Running locally

```sh
cargo run -p bingo-server
```

### Docker

```sh
ALLOWED_ORIGINS=https://<user>.github.io docker compose -f deployment/compose.yaml up -d --build
```

`deployment/compose.yaml` builds the image from `deployment/server/Dockerfile` (with the repository root as build context) and keeps the database in the `bingo-data` volume, so sessions survive container restarts.

### HTTPS

A frontend served over HTTPS (such as GitHub Pages) can only reach a server that is also served over HTTPS (`https://` and `wss://`). Put the server behind a reverse proxy that terminates TLS and forwards WebSocket upgrades, and set `TRUST_PROXY_HEADERS=true` so the join attempt limit uses the real client address. Example with Caddy:

```
bingo.example.com {
    reverse_proxy localhost:8080
}
```

### Protocol types

The TypeScript protocol types in `web/src/lib/protocol/` are generated from the Rust definitions:

```sh
cargo run -p bingo-protocol --bin export-types
```
