## 1. Backend

- [x] 1.1 Split `Session::close()` (no gala, no randomness) and `Session::close_with_gala(random)` (requires a finished game)
- [x] 1.2 Add `Command::CloseSessionWithGala`, handle it in the service with the recording random source, bump `PROTOCOL_VERSION` to 11 and `JOURNAL_VERSION` to 9
- [x] 1.3 Regenerate the TypeScript protocol types and restart the dev server

## 2. Web

- [x] 2.1 Add the `closeSessionWithGala` host action (only with finished games) and host command
- [x] 2.2 Show the gold "Awards gala" button and the red "Close session" button with their confirmations, es/en messages
- [x] 2.3 Update the sandbox scenarios if they rely on closing; republish to Cloudflare and ask the user for approval

## 3. Tests (after approval)

- [x] 3.1 Domain and application tests: plain close has no gala, gala close draws it, gala close rejected without a finished game, replay, protocol version 11; regenerate the web transcript fixture
- [x] 3.2 Web tests: allowed actions, the two buttons and confirmations, commands sent
- [x] 3.3 Run `cargo test`, `cargo clippy --all-targets`, `cargo fmt --all --check`, `npm test`, `npm run check` and `openspec validate close-with-gala`
