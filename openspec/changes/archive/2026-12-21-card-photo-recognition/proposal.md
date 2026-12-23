# Proposal

## Why

Registering a paper card means typing 15 numbers by hand for every card, which is slow and error-prone when many paper players arrive at once. The card rules already allow numbers "read from a photo", but the host controller only offers typing. The host should be able to point the phone at the paper card and get the numbers filled in, then fix any misread number before registering.

## What Changes

- The paper card dialog gains a "Scan card" action that opens a card scanner on the host controller.
- The scanner shows the live rear camera with a 3 × 9 guide to frame the numbers of the card, and a button to take the picture. When the live camera is not available (no permission, no secure connection, no camera), it falls back to taking or choosing a photo with the device's own picker.
- After the picture, the host sees it with four corner handles placed on the guide and can drag them onto the corners of the number grid before reading it.
- The numbers are read entirely on the device with a local OCR engine served by the site itself. No picture leaves the device and no picture is kept.
- The read numbers fill the paper card form row by row. Cells the reader is unsure about, and numbers that do not fit their column, are left for the host to check and are highlighted. The existing paper card checks apply and nothing is sent until the host taps Register.
- The site serves the OCR engine and its data itself; its content security policy allows the engine's WebAssembly and worker.
- New sandbox scenarios show the scanner states with made-up data.
- The host sees, without anyone claiming, every card whose open figure is complete (paper cards included) and can claim on the player's behalf from the review window; digital players still claim to pause automatic drawing.
- From the first playtest: the card's grid is located automatically, the scanner fills the screen and follows the phone's orientation, and the host's game box shows cards, pool, line and bingo in one row on narrow phones.
- The host can abort a game in play. It goes back to card selection with the same number; players keep their cards and payments, the extra pot is pending again, and anything won in it is cancelled and not counted. The TV shows a banner and every player gets a notice they close themselves.

## Capabilities

### New Capabilities
- `web/paper-card-scan`: scanning a paper card on the host controller: camera capture with a guide, photo fallback, corner adjustment, local recognition, and turning the reading into a reviewable proposal.

### Modified Capabilities
- `web/host-players`: registering a paper card can start from a scan that fills the form; read numbers the reader is unsure about are highlighted for the host.
- `web/publishing`: the published site serves the recognition engine and data itself and allows them in its content security policy.
- `web/dev-sandbox`: scenarios for the card scanner.
- `web/host-game-control`: prize figures in one row; an "Abort game" action.
- `web/host-claims`: unclaimed complete cards shown to the host.
- `bingo/game-session`: aborting a game in play.
- `server/realtime-protocol`: abort game command and game aborted event.
- `web/display-screen`: aborted game banner.
- `web/player-game`: aborted game notice.

## Impact

- The scanner is web only; the `RegisterPaperCard` command is unchanged. Aborting a game adds a domain operation, a protocol command and event (protocol version bump) and a journal-replayable command.
- New dependency: `tesseract.js` (Apache-2.0) and its English trained data, bundled and served from the site, loaded only when the scanner opens.
- New development dependencies: `@vitest/browser-playwright` and `playwright` (both exact versions), so a `browser` Vitest project runs the locator and the reader in the installed Chrome; no browser is downloaded.
- New port `CardRecognizer` in the web application layer with a Tesseract adapter; new pure domain module for turning cell readings into form rows.
- `PaperCardForm.svelte` gains a scan entry point and highlighted cells; new scanner components.
- `build/content-security-policy.ts` gains `'wasm-unsafe-eval'` and a `worker-src`.
- New messages in English and Spanish.
