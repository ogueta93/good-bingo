# Architecture

Good Bingo is a Rust server that owns the game and a static site that shows it. They share nothing but a typed protocol.

```mermaid
flowchart LR
  subgraph Site
    D[Display]
    G[Game Master]
    P[Players]
  end
  D & G & P <-->|"WebSocket: commands, events"| S[bingo-server]
  D & G & P -->|"HTTP: create, join"| S
  S --> J[(SQLite journal)]
```

## Principles

- **The server decides.** Clients send commands; the server checks the role and the rules, and tells everyone what happened. The site never works out a result by itself.
- **Hexagonal architecture on both sides.** The rules know nothing about networks, storage or screens. Adapters depend on them, never the other way round.
- **Each role receives only what it may know.** Another player's cards, the Game Master's code or whether a waiting claim is correct are never sent to a device that should not see them.

## Server

| Crate | Responsibility |
| --- | --- |
| `bingo-domain` | Cards, draw, claims, prizes, statistics and awards. Pure rules: time and randomness come from outside |
| `bingo-application` | One session from the outside: devices and permissions, commands, what each role sees, automatic draw, replay |
| `bingo-protocol` | Types of every message, from which the TypeScript types are generated |
| `bingo-server` | Adapters: HTTP and WebSocket (Axum), storage (SQLite), clock, randomness and limits |

### Sessions are actors

Each session runs in its own task and handles one message at a time, so the game needs no locks and sessions do not wait for each other. The directory maps game codes and device tokens to sessions.

### The journal

Every accepted command is stored, together with the random values it used, before anyone hears about it. A session is rebuilt by replaying its journal, so a restart loses nothing and gives the same balls. There is no other stored state.

`JOURNAL_VERSION` must go up whenever old records would replay differently. Sessions stored with an older version are discarded at startup.

## Protocol

1. A device creates or joins a session over HTTP and receives a private **token**. The server stores only its hash.
2. It opens the WebSocket and identifies itself with `hello`, the token and `PROTOCOL_VERSION`.
3. The server answers with a **snapshot** of everything its role can see, and then sends **events**.
4. Each command carries a request id and is answered with `accepted` or `rejected` and an error code.

Every message is listed in [Protocol](protocol.md). A site built for another protocol version is asked to reload. Heartbeats let both ends notice a dead connection, and reconnecting always starts from a new snapshot.

## Site

| Folder in `web/src` | Responsibility |
| --- | --- |
| `domain` | Pure functions: session state, filters, marking, prizes on screen |
| `application` | Connection, commands and sound, written against the interfaces in `ports.ts` |
| `adapters` | The browser: WebSocket, audio, camera, storage, card reading |
| `ui` | Svelte components and screens, one folder per role |
| `lib/protocol` | Types generated from Rust |
| `sandbox` | Made-up games to work on the screens, only in development |

`main.ts` puts the pieces together. The state of a session is the last snapshot with every later event applied by a pure function in `domain/session-state.ts`.

Everything drawn on screen is code: the pixel art is SVG and CSS, with the colours in `ui/styles/tokens.css`. The voices, effects and music are audio files made by `tools/sound`.

Each screen has a plain address, such as `/host/ABC234`. Secret codes in links go after a `#`, the part of an address that browsers do not send to the web server.
