# Development

Start with the [quick start](../README.md#quick-start), and read [Architecture](architecture.md) to know where things go. The coding rules are in [AGENTS.md](../AGENTS.md); they apply to people too.

## How changes are made

Behaviour is specified before it is written, with [OpenSpec](https://github.com/Fission-AI/OpenSpec):

1. Branch from `develop`.
2. Describe the change in `openspec/changes/<name>/`: proposal, requirements, design and tasks.
3. Implement it and have a person review it.
4. Write the tests.
5. Move its requirements into `openspec/specs/` with `openspec archive`, and merge into `develop`.

`main` is the stable branch. GitHub runs every check on each push to either branch and on pull requests.

`openspec/specs/` always describes what the app does today. When in doubt about a behaviour, look there first.

## Seeing screens without playing

The development site includes a sandbox with made-up games:

```
http://localhost:7069/?sandbox=<scenario>&role=<display|host|player>
```

The bar at the bottom switches scenario and role, `R` plays the scenario again and `H` hides the bar. Scenarios live in `web/src/sandbox/scenarios.ts`; add one for any situation that is hard to reach by playing. The sandbox is not part of the production build.

## Changing the protocol

1. Edit the types in `crates/bingo-protocol` and update [Protocol](protocol.md).
2. Raise `PROTOCOL_VERSION`, and also `JOURNAL_VERSION` if stored commands change.
3. Regenerate the TypeScript types. Never edit `web/src/lib/protocol` by hand.

   ```sh
   cargo run -p bingo-protocol --bin export-types
   ```

4. Regenerate the sessions that the site tests replay:

   ```sh
   UPDATE_WEB_FIXTURES=1 cargo test -p bingo-application --test web_transcripts
   ```

The checks on GitHub fail if either is out of date.

## Tests

| What | Where |
| --- | --- |
| Rules | `crates/bingo-domain` |
| Permissions, views and replay | `crates/bingo-application/tests` |
| Real server over HTTP and WebSocket | `crates/bingo-server/tests` |
| Site logic and screens | `web/tests` |
| Site features that need a real browser | `web/tests/browser`, which use the installed Chrome |

Run everything before merging:

```sh
cargo fmt --all --check && cargo clippy --all-targets && cargo test
cd web && npm run check && npm test
```

## Translations

Texts are in `web/messages/es.json` and `web/messages/en.json`. Both files must have the same keys. The code generated in `web/src/paraglide` is not committed: `npm run check`, `dev` and `build` create it.

## Sounds

The audio files are committed, so this is only needed to change them. See [tools/sound](../tools/sound/README.md).

## Playing on your local network

QR codes use the address the site was opened with, so open it with the computer's network address rather than `localhost`. With `192.168.1.20` as an example:

```sh
BIND_ADDRESS=0.0.0.0:8080 ALLOW_INSECURE_HTTP=true \
ALLOWED_ORIGINS=http://192.168.1.20:7069 cargo run -p bingo-server

cd web
VITE_SERVER_URL=http://192.168.1.20:8080 npm run dev -- --host
```

Then open `http://192.168.1.20:7069`. These connections are not encrypted, so use this only on a network you trust. Browsers do not allow the live camera on such an address; paper cards can still be read from a photo.
