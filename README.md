# good-bingo

## Server

The Rust server (`crates/bingo-server`) hosts the game sessions over HTTP and WebSocket and stores them in SQLite. The frontend is a static site served separately (for example from GitHub Pages) and talks to the server cross-origin.

### Configuration

The server is configured through environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `BIND_ADDRESS` | `127.0.0.1:8080` | Address and port the server listens on; by default only this machine can reach it (the container listens on `0.0.0.0:8080`) |
| `DATABASE_PATH` | `./data/bingo.sqlite` | SQLite database file, created if missing |
| `STORAGE_KEY` | none | Encrypts the stored sessions; at least 32 characters, for example from `openssl rand -hex 32`. Without the same key they cannot be read again |
| `ALLOWED_ORIGINS` | `http://localhost:7069` | Comma-separated frontend origins allowed for HTTP and WebSocket; they must use `https://` except on this machine |
| `ALLOW_INSECURE_HTTP` | `false` | Accept `http://` origins from other machines. Connections are then not encrypted: only for a private network |
| `INACTIVE_SESSION_HOURS` | `6` | Hours without commands or connected devices before a session is deleted |
| `CLOSED_SESSION_RETENTION_HOURS` | `24` | Hours a closed session is kept before it is deleted |
| `MAX_ACTIVE_SESSIONS` | `100` | Maximum number of sessions at the same time |
| `MAX_DEVICES_PER_SESSION` | `200` | Maximum number of devices that can join one session |
| `MAX_SESSIONS_PER_ADDRESS_HOUR` | `20` | Maximum number of sessions one client address can create per hour |
| `TRUST_PROXY_HEADERS` | `false` | Use the last address of `X-Forwarded-For`, the one the reverse proxy adds, as the client address (only behind one trusted reverse proxy) |
| `RUST_LOG` | `info` | Log level |

An invalid value stops the server at startup with an error naming the variable.

### Running locally

```sh
cargo run -p bingo-server
```

### Docker

```sh
cp deployment/.env.example deployment/.env   # then set the domain, the site's address and the storage key
docker compose -f deployment/compose.yaml up -d --build
```

`deployment/compose.yaml` builds the image from `deployment/server/Dockerfile` (with the repository root as build context) and keeps the database in the `bingo-data` volume, so sessions survive container restarts. It also starts Caddy, which serves the server over HTTPS at `DOMAIN` and obtains its certificate; ports 80 and 443 must be reachable from the internet. Keep `STORAGE_KEY` safe: without it the stored sessions cannot be read.

### HTTPS

A frontend served over HTTPS (such as GitHub Pages) can only reach a server that is also served over HTTPS (`https://` and `wss://`). The compose file already does this. To use your own reverse proxy instead, start only the server with `docker compose -f deployment/compose.yaml up -d --build bingo-server` and forward HTTPS requests and WebSocket upgrades to `127.0.0.1:8080`, the only address it is published on. `TRUST_PROXY_HEADERS=true` makes the limits use the last address of `X-Forwarded-For`, so the proxy must add the client's address there. With another proxy in front, such as Cloudflare, configure yours to pass on the real client address.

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

### Testing from a phone on the local network

QR codes and join links use the address the site was opened with, so a phone can only follow them if that address is reachable from it. With `192.168.1.20` standing for the computer's address on the local network:

```sh
BIND_ADDRESS=0.0.0.0:8080 ALLOW_INSECURE_HTTP=true \
ALLOWED_ORIGINS=http://localhost:7069,http://192.168.1.20:7069 cargo run -p bingo-server
cd web
VITE_SERVER_URL=http://192.168.1.20:8080 npm run dev -- --host
```

Then open `http://192.168.1.20:7069` on the computer, not `localhost`, so the QR codes carry that address. Every device on the network can reach both while they run. Each address keeps its own saved sessions, so games joined through `localhost` are not remembered there.

### Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_SERVER_URL` | `http://localhost:8080` | Server address used for HTTP and WebSocket (`https` becomes `wss`). A build needs `https://` except for this machine |
| `VITE_BASE_PATH` | `/` | Path the site is served from, starting and ending with `/`, for example `/good-bingo/`. The publication workflow takes it from GitHub Pages |
| `VITE_ALLOW_INSECURE_HTTP` | `false` | Build for an `http://` server on another machine. Only for a private network |

Variables can be set in the environment or in `web/.env.local`.

### Host controller

Creating a game or joining as host opens the host controller, with four sections:

- **Game:** settings and series before drawing, drawing, pausing, auto-draw, claim arbitration, live standings with each player's chance of winning, next game and closing the session. A claim made while auto-draw is on pauses the game.
- **Players:** adding players without a phone, renaming, resting, removing, link codes to play from a phone, and paper cards typed row by row.
- **Results:** the settlement of the finished game, winner corrections and the session totals.
- **Access:** QR codes to invite players and the display, and the private host code to add another host controller.

Links that carry a secret, such as a player's link code or the host code, join directly and are then removed from the address bar and the browser history. Regenerating the host code disconnects every other host controller.

### Player screen

Joining as a player opens the player screen, with three sections:

- **Game:** during card selection, the amount owed, random cards, a catalogue to choose cards (favourite numbers, even, odd or last-digit order, series), and releasing cards. During the drawing, the drum and the last ball, the player's cards and the line and bingo claim buttons. Marking is always manual: tapping a drawn number marks it on every card that has it, and tapping it again unmarks it.
- **Results:** the settlement of the finished game with the player's prizes highlighted, and their session balance.
- **Me:** renaming, resting the next game, leaving on this device, and leaving the session for good between games.

### Display screen

Joining as display turns a TV or a large screen into the room's view of the game. It has no controls:

- **Card selection:** the game code, a QR code to join as a player, and the players with their cards.
- **Drawing:** the drum and the last ball, the board, the counters and the auto-draw countdown, a ranking of the players closest to line and bingo, a large announcement while a claim waits, and the winning cards once a figure is resolved.
- **Finished:** the winning cards and the payout panel.

The display can call the balls, claims and winners aloud with the browser's own speech synthesis, in the screen's language. Browsers only allow sound after a tap, so the first time it shows a "tap to turn the voice on" button. The voice can be muted, and the choice is remembered on that device. Nothing is sent to any service.

### Translations

Texts live in `web/messages/es.json` and `web/messages/en.json` and are compiled by Paraglide JS. Every key must exist in both files.

### Session transcripts

Some web tests replay session transcripts that the server's own code produces, stored in `web/tests/fixtures/`. After changing the protocol or the session rules, regenerate them:

```sh
UPDATE_WEB_FIXTURES=1 cargo test -p bingo-application --test web_transcripts
```

Without the variable, that test fails if the stored transcripts are out of date.

### Art

The look is the project's own "neon night" casino pixel art.

- **Drawn in code:** the board, the drum, the balls, the icons and the pixel digits are SVG generated in code (`web/src/ui/components/*-art.ts`, `pixel-icons.ts`, `pixel-digits.ts`). There are no image files.
- **CSS:** frames, buttons, counters and the payout panel are drawn in CSS.
- **Colors:** every color comes from the tokens in `web/src/ui/styles/tokens.css`, so a tone changes everywhere at once.
- **Pixel scale:** pixels are drawn at a whole-number scale: 2 on phones, 3 on tablets, and from 1440 px wide 3 for frames and 4 for the board, drum and balls.
- **Font:** titles and buttons use Pixelify Sans, bundled from npm under the SIL Open Font License.

Earlier versions used a licensed asset kit. It is no longer used. Its folder names stay in `.gitignore` so a leftover local copy is never committed.

### Publishing to GitHub Pages

`.github/workflows/pages.yml` checks that the protocol types and session transcripts are up to date, type-checks, tests and builds the site, and publishes it on every push to `main`. To set it up:

1. In the repository settings, set Pages to deploy from **GitHub Actions**.
2. Add the repository variable `BINGO_SERVER_URL` with the public server address, for example `https://bingo.example.com`. The workflow fails without it.
3. Add the Pages origin (for example `https://<user>.github.io`) to the server's `ALLOWED_ORIGINS`.

The server must be reachable over HTTPS (see [HTTPS](#https)), because a page served over HTTPS cannot open `ws://` connections.

GitHub Pages opens addresses such as `/host/ABC234` through `404.html`, a copy of `index.html` that the build writes. On another web server, answer unknown addresses with `index.html`.
