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

### Testing from a phone on the local network

QR codes and join links use the address the site was opened with, so a phone can only follow them if that address is reachable from it. With `192.168.1.20` standing for the computer's address on the local network:

```sh
ALLOWED_ORIGINS=http://localhost:7069,http://192.168.1.20:7069 cargo run -p bingo-server
cd web
VITE_SERVER_URL=http://192.168.1.20:8080 npm run dev -- --host
```

Then open `http://192.168.1.20:7069` on the computer, not `localhost`, so the QR codes carry that address. Every device on the network can reach both while they run. Each address keeps its own saved sessions, so games joined through `localhost` are not remembered there.

### Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_SERVER_URL` | `http://localhost:8080` | Server address used for HTTP and WebSocket (`https` becomes `wss`) |
| `VITE_ASSET_KIT` | (on) | Set to `off` to ignore the local asset kit |

Variables can be set in the environment or in `web/.env.local`.

### Host controller

Creating a game or joining as host opens the host controller, with four sections:

- **Game:** settings and series before drawing, drawing, pausing, auto-draw, claim arbitration, progress and probabilities, next game and closing the session. A claim made while auto-draw is on pauses the game.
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

### Asset kit

The look is built around the licensed `lottery-keno-kit-32-pro` pixel-art kit. Put the kit folder at the repository root to use it. Buttons, HUD panels, the drum, the payout panel, the board frame, balls, coins and tickets then come from the kit. They are drawn at a whole-number pixel scale: 2 on phones, 3 on tablets, 4 from 1440 px wide.

Some kit pieces have English text drawn into them (button labels, MATCH, PICKS, PRIZE, LOTTO, PAYS, KENO). The Vite plugin in `web/build/kit-pieces.ts` makes copies of those pieces without the text, so the app can write translated text on top:
- the rectangles to erase are listed in `web/build/kit-text-regions.json`;
- the copies go to `web/.kit-pieces/`;
- a copy is made again only when its source file or its regions change;
- editing the regions file during `npm run dev` regenerates the copies and reloads the page.

The kit and `web/.kit-pieces/` are ignored by git and must never be committed or uploaded. The license forbids redistributing the kit, even modified. Automated builds never download it.

Without the kit, the app draws the same HUD style with CSS and the bundled Pixelify Sans font. The GitHub Pages build always looks like that. To preview that look locally while the kit is present, set `VITE_ASSET_KIT=off`:

```sh
VITE_ASSET_KIT=off npm run dev
```

### Publishing to GitHub Pages

`.github/workflows/pages.yml` checks that the protocol types and session transcripts are up to date, type-checks, tests and builds the site, and publishes it on every push to `main`. To set it up:

1. In the repository settings, set Pages to deploy from **GitHub Actions**.
2. Add the repository variable `BINGO_SERVER_URL` with the public server address, for example `https://bingo.example.com`. The workflow fails without it.
3. Add the Pages origin (for example `https://<user>.github.io`) to the server's `ALLOWED_ORIGINS`.

The server must be reachable over HTTPS (see [HTTPS](#https)), because a page served over HTTPS cannot open `ws://` connections.
