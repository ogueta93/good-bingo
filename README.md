# Good Bingo

A self-hosted web app to play Spanish 90-ball bingo with friends in the same room. The TV shows the draw and calls the balls, everyone plays on their phone or on a paper card, and one person runs the game from any device. There is nothing to install and no account to create: a six-character code is enough to join.

- **Three roles:** the TV display, the Game Master who runs the game, and the players.
- **Paper and digital cards together:** the Game Master can scan paper cards with the camera.
- **Fair by design:** the server draws the balls and checks every claim.
- **Prizes worked out for you:** line, bingo, ties, rounding and what carries over to the next game. The app only does the sums; it never handles money.
- **A show on the TV:** recorded voices, music, animations and an awards gala to end the night.
- **Spanish and English.**

![The TV during the draw, with the animation of number 22](docs/images/display-draw.webp)

| The winners | The awards gala |
| --- | --- |
| ![The TV celebrating five line winners](docs/images/display-win.webp) | ![An award on the TV](docs/images/display-gala.webp) |

<p align="center">
  <img src="docs/images/player.webp" width="32%" alt="A player's phone with their cards">
  &nbsp;&nbsp;
  <img src="docs/images/game-master.webp" width="32%" alt="The Game Master's phone with a claim waiting">
</p>

## Quick start

You need [Rust](https://rustup.rs) (stable) and Node.js 24.

```sh
# Terminal 1: the server, on http://localhost:8080
cargo run -p bingo-server

# Terminal 2: the site, on http://localhost:7069
cd web
npm install
npm run dev
```

Open http://localhost:7069 and create a game. To join from real phones, see [Playing on your local network](docs/development.md#playing-on-your-local-network).

## Common commands

| Command | Where | What it does |
| --- | --- | --- |
| `cargo run -p bingo-server` | root | Starts the server |
| `cargo test` | root | Runs the server tests |
| `cargo clippy --all-targets` | root | Lints the server |
| `cargo run -p bingo-protocol --bin export-types` | root | Regenerates the TypeScript protocol types |
| `npm run dev` | `web/` | Starts the site with live reload |
| `npm test` | `web/` | Runs the site tests |
| `npm run check` | `web/` | Compiles the translations and checks the types |
| `npm run build` | `web/` | Builds the static site into `web/dist` |

## Project structure

```
crates/
  bingo-domain/       Rules of the game, with no dependencies on the outside
  bingo-application/  Sessions, permissions, views and the command journal
  bingo-protocol/     Messages between the server and the site
  bingo-server/       HTTP, WebSocket and SQLite
web/                  The site: display, Game Master and player screens
deployment/           Docker Compose files for production
openspec/specs/       Expected behaviour, requirement by requirement
tools/sound/          Generator of the voices, effects and music
docs/                 Documentation
```

## Technologies

- **Server:** Rust, Tokio, Axum, SQLite through SQLx.
- **Site:** TypeScript, Svelte 5, Vite, Paraglide for translations, Tesseract.js to read paper cards on the device.
- **Deployment:** Docker Compose with Caddy for the server, GitHub Pages for the site.

## Documentation

- [User guide](docs/user-guide.md): how a bingo night works, role by role.
- [Architecture](docs/architecture.md): how the pieces fit together and why.
- [Protocol](docs/protocol.md): messages between the site and the server, to write another client.
- [Development](docs/development.md): working on the code, tests and tools.
- [Deployment](docs/deployment.md): putting it on the internet, configuration and security.

## Built with AI

This project was written with the help of AI, directed and reviewed by a person. It is also AI-friendly: [AGENTS.md](AGENTS.md) gives coding agents the project's rules, and [openspec/specs](openspec/specs) describes the expected behaviour in a form that both people and agents can work from. Use whichever tools you like, or none.

## Author and license

Created by [ogueta93](https://github.com/ogueta93). Good Bingo is free software under the [GNU Affero General Public License v3.0](LICENSE). You can use, change and share it; if you offer a modified version to others, even only over a network, you must share its source code with them.

Sounds and voices are listed with their sources in [CREDITS.md](web/src/assets/sound/CREDITS.md). The fonts, Pixelify Sans and Jersey 10, are under the SIL Open Font License, and Tesseract.js is under Apache 2.0.
