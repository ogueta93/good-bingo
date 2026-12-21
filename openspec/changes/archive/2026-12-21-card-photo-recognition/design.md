# Design

## Context

- `PaperCardForm.svelte` keeps 15 text fields (`texts`, five per row) and derives a `PaperCardDraft` through `draftPaperCard` in `domain/paper-card.ts`. It already highlights invalid fields with `aria-invalid` and lists problems. Registration sends `registerPaperCard(playerId, rows)`; the server looks the card up (pool card, new paper card or rejection).
- The web app follows ports and adapters: `application/ports.ts` declares ports, `adapters/` implements them, `domain/` is pure, and `ui/` only talks to the application through the context.
- The production CSP (`build/content-security-policy.ts`, build only) is `default-src 'self'`. It has no `script-src` exception for WebAssembly and no `worker-src`.
- `getUserMedia` only works in a secure context: HTTPS or localhost. GitHub Pages and the Cloudflare tunnels are HTTPS. The LAN dev URL (`http://192.168.x.x:7069`) is not.
- Spanish 90-ball cards print a 3 × 9 grid, often with coloured blank cells, a frame, and a header (series and card number) outside the grid.
- Decisions agreed with the user: live camera plus photo fallback; Tesseract.js served locally; host only.

## Goals / Non-Goals

**Goals:**
- Fill the paper card form from a picture in a few seconds on a mid-range phone.
- Keep every picture on the device and load nothing from third parties.
- Make doubtful numbers obvious so the host fixes them before registering.
- Keep the recognition behind a port so the engine can be replaced.

**Non-Goals:**
- Reading the card's series or card number, or several cards in one picture.
- Scanning by players, or registering without the host's review.
- Recognition on the server or with cloud services.

## Decisions

### 1. Grid located automatically, corrected by the host
The live view draws the 3 × 9 guide only as framing help. After capture or choice, a `CardLocator` port proposes the corners; the host checks them and drags any handle that is off. The first playtest showed that aligning the live guide with a real card is impractical and that adjusting four handles by hand is slow.

`adapters/grid-locator.ts` (plain canvas pixels, no extra library):

1. **Rough outline.** The picture is scaled to 1400 px, blurred twice (this removes screen moiré), thresholded against the local mean and dilated by one pixel. The biggest sparse connected shape that does not touch the search area's edge is the card's ruling; when a shape almost as wide sits inside it (a frame around the grid), the inner one wins. Its extreme points and its bounding box are both kept as candidates, and for a capture the guide is a third one. A capture searches around the guide; a chosen photo searches the whole picture.
2. **Ruling fit.** Each candidate is warped with a 15 % margin into a small image (40 px per cell), and darkness profiles are taken across and down. A ridge filter keeps narrow peaks only, so rows of digits do not pass for lines. The fit is the first and last of 4 (across) and 10 (down) evenly spaced lines that maximises the weakest line plus a share of the average. A small penalty for drifting from the candidate keeps a neighbouring card's frame, one cell away, from pulling the fit. The best fit over the candidates gives the corners; without one, the candidate itself is used, and with no candidate the guide. A small homography (four points to a rectangle, solved with an 8 × 8 linear system) warps the grid area into a straight image of fixed size (for example 900 × 300 px) on an `OffscreenCanvas`, or a `canvas` where that is not available.

- *Alternative:* OpenCV.js contour detection. It would cost about 8 MB, and it is fragile with coloured cells and frames. Rejected.

### 2. Reading numbers wherever they sit
Cutting fixed cells with a margin failed on real cards: numbers printed close to the ruling were clipped and then dropped, and slightly wrong corners shifted them across cells. The adapter now finds numbers in the whole straightened grid:

1. **Ink.** The grid is warped at 120 px per cell with bilinear sampling, blurred, and thresholded against the local mean, so tinted blank cells stay paper.
2. **Ruling removal.** Ink runs longer than 70 % of a cell, across or down, are erased; runs tolerate a one-pixel slant and bridge gaps of up to four pixels. Erased vertical runs are kept as walls.
3. **Digits.** Connected shapes sized and shaped like a digit (height, width, aspect and fill) are kept and joined left to right into numbers when they overlap vertically, sit close, fit in about one cell, and no wall lies between them.
4. **Reading.** Each number is cut out, scaled to a 40 px height, padded and passed to Tesseract with the digit whitelist and `SINGLE_WORD`. It lands in the cell under its centre; a cell keeps its most confident number.

With the reading tolerant, a grid fit a little outside the ruling (a frame, a footer) still reads correctly. On the playtest photo (six cards photographed from a screen) all 90 numbers were read.

- *Alternative:* reading the whole grid as one text. This loses positions and misreads coloured cells. Rejected.

### 3. Port and adapter
`application/ports.ts` gains:

```ts
interface CardRecognizer {
  read(picture: ImageBitmap, corners: Quad, progress: (stage: ReadingStage) => void): Promise<CellReading[][]>;
}
type CellReading = { kind: 'blank' } | { kind: 'number'; value: number; confidence: number } | { kind: 'unreadable' };
```

- `CardLocator.locate(picture, around: Quad | null): Quad | null` proposes the corners; `adapters/grid-locator.ts` implements it.
- `adapters/card-image.ts` holds the shared pixel helpers (scaling, greyscale, blur, local means, ink mask, dilation, connected shapes).
- `adapters/tesseract-card-recognizer.ts` holds the warp, the ruling removal, the digit grouping and Tesseract.
- The adapter creates the worker lazily on first `read`, keeps it for the visit, and imports `tesseract.js` dynamically, so it stays out of the main bundle.
- The geometry (homography, projected grid lines) lives in a pure module, so it can be tested without a canvas.

### 4. Domain: turning readings into a proposal
New pure module `domain/card-reading.ts`:

```ts
proposeRows(readings: CellReading[][]): { rows: (number|null)[][]; doubtful: Set<position> }
```

- For each row it takes the number cells.
- A number is doubtful when its confidence is under a threshold (about 70) or `columnOf(value) !== cellColumn`. A wrong-column number is still proposed, because it is more useful than an empty field.
- An unreadable cell is counted as a missing number.
- If a row has more than five numbers, it keeps the five with the highest confidence, preferring the ones in the right column.
- The result is padded or cut to five entries per row, in column order.

This reuses `columnOf` and `NUMBERS_PER_ROW` from `paper-card.ts`.

### 5. UI composition
New components follow the existing `Dialog`, `Button` and `CardGrid` look:

- `CardScanner.svelte` is a full-screen `Dialog` with three steps: camera, adjust and reading. It receives the recognizer from the host context and emits `onread(proposal)`.
- `CameraView.svelte` wraps the `video` element and the guide overlay. It owns the `MediaStream` and stops its tracks on destroy. It gets the stream from a `Camera` port (`getUserMedia` with the rear camera, about 1920 × 1080) and captures with `createImageBitmap` of the current video frame. The sandbox's camera is a canvas stream of the sample card.
- `CornerAdjuster.svelte` shows the picture and four pointer-draggable handles with a magnifier. It draws the projected grid as an SVG overlay.
- The photo button is a hidden `<input type="file" accept="image/*" capture="environment">`. The file is decoded with `createImageBitmap(file, { imageOrientation: 'from-image' })`.

`PaperCardForm` gains a "Scan card" button next to the hint. When it receives a proposal it replaces `texts` and keeps a `doubtful` set of positions. A position leaves the set when its input changes. Highlighting uses a distinct "check" style (amber), not `aria-invalid` red, so it reads as "review" rather than "error". The real problems from `draftPaperCard` still show in red.

The host context gains `recognizer: CardRecognizer`. It is wired in the host composition root with the Tesseract adapter, and in the sandbox with a fake adapter that returns scripted readings, with optional delays and failure.

### 6. Serving the engine locally
The dependencies are `tesseract.js` (Apache-2.0), with its `tesseract.js-core` WebAssembly, and the English LSTM integer data from `@tesseract.js-data/eng` (`4.0.0_best_int/eng.traineddata.gz`, about 3 MB).

- A small Vite plugin (`build/ocr-assets.ts`) copies the worker script, the three LSTM-only cores (plain, SIMD and relaxed SIMD) and the trained data into an `ocr/` folder with fixed names. It emits them at build time and serves them from the dev server.
- Tesseract picks the core itself from a folder and fetches `<langPath>/eng.traineddata.gz`, so hashed file names would not work. Fixed names are the simplest fit.
- The adapter passes `new URL('ocr/', document.baseURI)` as `workerPath` folder, `corePath` and `langPath`, with `workerBlobURL: false` and `gzip: true`. Routes are hash-based, so the base URI is the site root, also under the GitHub Pages project path.
- Only the small Tesseract client (about 17 kB) is a lazy chunk of the bundle; the engine files are fetched when the first card is read.

The CSP adds `script-src 'self' 'wasm-unsafe-eval'` and `worker-src 'self'`. `connect-src 'self'` already covers fetching the data. Dev builds have no CSP, so this only affects the build.

### 7. Privacy and resources
- Pictures exist only as `ImageBitmap` or canvas objects in memory. They are closed or released when the scanner closes.
- Nothing is uploaded, and the server protocol is unchanged.
- The camera is stopped on step change, on close and on `visibilitychange` to hidden.

### 8. Localization
New messages go in `messages/en.json` and `messages/es.json`. They cover:

- the scan button and the scanner title;
- the framing hint and the capture and photo buttons;
- the "camera not available" text;
- the adjust hint;
- the reading and preparing stages;
- the failure text, plus "Try again" and "Type instead";
- "{count} numbers to check".

### 9. Aborting a game
- **Domain.** `Session::abort_game` accepts only drawing or paused. It replaces the game with `Game::new(same number)`, so drum, marks, claims and figures are fresh, and restores `extra_pot` from the aborted game's stored extra pot. `paid` and the card pool are untouched. Results are written to the ledger only when a game finishes, so an aborted game never reaches it and a resolved line is simply dropped with the game. It emits `SessionEvent::GameAborted { game }`.
- **Application.** `Command::AbortGame` is host only. Its effect broadcasts `Event::GameAborted { game }` to everyone and asks for a resync, like opening the next game, so every device gets a fresh snapshot (marks, held cards, probabilities, host view). Automatic drawing resets itself because the phase is card selection again. The journal records it as a normal device command, so replay rebuilds the same state. The protocol version increases.
- **Web state.** `gameAborted` projects the game back to card selection with the same number (the snapshot that follows is authoritative) and raises a `gameAborted` session notice.
- **Host.** A danger "Abort game" button beside the play controls opens the existing `ConfirmDialog`.
- **Display.** `FloatingAnnouncement` gains an aborted banner, shown like the extra pot banner for a few seconds.
- **Player.** `PlayerNotice` shows the aborted notice without the auto-dismiss timer, so it stays until closed.

## Risks / Trade-offs

- **Recognition quality on coloured or worn cards.** This is mitigated by the per-cell thresholding, the doubtful highlighting and the mandatory review. The confidence threshold will be tuned on real photos during the human review.
- **Bundle and first-use cost (about 3 to 4 MB).** The engine loads lazily, only for the host and only when reading. The browser caches it after the first use.
- **iOS Safari quirks.** The `video` element needs `playsinline`, and older versions may not capture from video. The picker path always works.
- **No live camera on the LAN dev URL.** This is expected. The photo fallback covers it, and the tunnels or Pages give HTTPS.
- **`wasm-unsafe-eval` widens the CSP slightly.** It only allows WebAssembly compilation, not JS eval. Script origins stay `'self'`.
