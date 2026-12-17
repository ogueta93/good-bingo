# good-bingo

## Server

The Rust server (`crates/bingo-server`) hosts the game sessions over HTTP and WebSocket and stores them in SQLite. The frontend is a static site served separately (for example from GitHub Pages) and talks to the server cross-origin.

### Configuration

The server is configured through environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `BIND_ADDRESS` | `0.0.0.0:8080` | Address and port the server listens on |
| `DATABASE_PATH` | `./data/bingo.sqlite` | SQLite database file, created if missing |
| `ALLOWED_ORIGINS` | `http://localhost:7069` | Comma-separated frontend origins allowed for HTTP and WebSocket |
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

The same command writes `protocolVersion.ts`, so the frontend always sends the protocol version of the server it was generated from. Never edit these files by hand.

## Web

The frontend (`web/`) is a Svelte 5 + Vite single-page app in Spanish and English. It is built as static files and talks to the server configured at build time.

### Development

Requires Node 24 (see `web/.nvmrc`). Start the server (`cargo run -p bingo-server`), then:

```sh
cd web
npm install
npm run dev
```

The site runs at `http://localhost:7069`, which the server allows by default. Other scripts:

| Script | Description |
| --- | --- |
| `npm run check` | Compiles the translations and type-checks the app |
| `npm test` | Runs the web tests |
| `npm run build` | Builds the static site into `web/dist` |
| `npm run preview` | Serves the built site at `http://localhost:7069` |

### Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_SERVER_URL` | `http://localhost:8080` | Server address used for HTTP and WebSocket (`https` becomes `wss`) |
| `VITE_ASSET_KIT` | (on) | Set to `off` to ignore the local asset kit |

Variables can be set in the environment or in `web/.env.local`.

### Translations

Texts live in `web/messages/es.json` and `web/messages/en.json` and are compiled by Paraglide JS. Every key must exist in both files.

### Session transcripts

Some web tests replay session transcripts that the server's own code produces, stored in `web/tests/fixtures/`. After changing the protocol or the session rules, regenerate them:

```sh
UPDATE_WEB_FIXTURES=1 cargo test -p bingo-application --test web_transcripts
```

Without the variable, that test fails if the stored transcripts are out of date.

### Optional asset kit

The site has its own look and works without any licensed assets. If the `lottery-keno-kit-32-pro/` folder exists at the repository root, the build also uses its symbol sprites. The kit is ignored by git and must never be committed, since its license forbids redistributing it. Automated builds never use it.

### Publishing to GitHub Pages

`.github/workflows/pages.yml` checks that the protocol types and session transcripts are up to date, type-checks, tests and builds the site, and publishes it on every push to `main`. To set it up:

1. In the repository settings, set Pages to deploy from **GitHub Actions**.
2. Add the repository variable `BINGO_SERVER_URL` with the public server address, for example `https://bingo.example.com`. The workflow fails without it.
3. Add the Pages origin (for example `https://<user>.github.io`) to the server's `ALLOWED_ORIGINS`.

The server must be reachable over HTTPS (see [HTTPS](#https)), because a page served over HTTPS cannot open `ws://` connections.
