## 1. Engine and publishing

- [x] 1.1 Add `tesseract.js` and `@tesseract.js-data/eng` as dependencies; serve the worker, the LSTM cores and the trained data from an `ocr/` folder of the site with a Vite plugin (emitted on build, served in dev)
- [x] 1.2 Add `script-src 'self' 'wasm-unsafe-eval'` and `worker-src 'self'` to `build/content-security-policy.ts`
- [x] 1.3 Check that a build keeps the engine out of the main bundle (inspect the build output without leaving `vite build` artefacts that break dev Paraglide)

## 2. Domain and application

- [x] 2.1 Add the `CardRecognizer` and `Camera` ports and `ReadingStage` to `application/ports.ts`
- [x] 2.2 Add `domain/card-reading.ts` with `proposeRows` (doubtful by confidence or wrong column, five most certain per row, column order, padding)
- [x] 2.3 Add a pure geometry module: homography from four corners, grid projection for drawing, and the 27 cell rectangles with margins

## 3. Tesseract adapter

- [x] 3.1 Implement `adapters/tesseract-card-recognizer.ts`: lazy dynamic import and a single worker for the visit, digit whitelist and single-word mode, progress stages
- [x] 3.2 Warp the picture onto the straightened grid with the homography (OffscreenCanvas with canvas fallback)
- [x] 3.3 Number finding on the whole straightened grid: local-mean ink, ruling removal with walls, digit grouping, placement by centre
- [x] 3.4 Wire the recognizer into the host context in the host composition root
- [x] 3.5 `CardLocator` port and `GridLocator` adapter: rough outline from the biggest ruling shape, then an even-ruling fit; wired into the host composition root

## 4. Scanner UI

- [x] 4.1 `CameraView.svelte`: rear camera with `playsinline`, 3 × 9 guide overlay, capture with `createImageBitmap` of the video frame, tracks stopped on destroy and when the page is hidden
- [x] 4.2 Photo picker input open to the photo library, live camera released while it is open, decoded with orientation from the image
- [x] 4.3 Camera availability detection (insecure context, no camera, permission denied) with the translated line and only the photo button
- [x] 4.4 `CornerAdjuster.svelte`: picture with four draggable handles starting on the located grid (or the guide), projected grid overlay and magnifier while dragging; Read and Retake actions
- [x] 4.5 `CardScanner.svelte`: full-screen dialog (new `fullscreen` option of `Dialog`, actions beside the picture on short landscape screens; camera and picture sized to the free space) with the camera, adjust and reading steps, progress indicator, failure state with Try again and Type instead, releasing pictures on close
- [x] 4.6 `PaperCardForm.svelte`: "Scan card" button, fill the fields from the proposal, amber highlighting of doubtful and empty fields cleared on edit, "{count} numbers to check" line
- [x] 4.7 Messages in `messages/en.json` and `messages/es.json` and Paraglide recompiled
- [x] 4.8 Host game box: cards, pool, line and bingo in one `StatStrip` row (column count option, amounts sized to the column, icons hidden in very narrow columns)

## 5. Sandbox

- [x] 5.1 Draw a sample paper card picture in the project (own art, slanted and with coloured blank cells)
- [x] 5.2 Fake recognizer for the sandbox with scripted readings, delay and failure
- [x] 5.3 Scenarios: corner adjustment with the sample picture, reading in progress, failed reading, proposal with numbers to check, clean proposal

## 6. Aborting a game

- [x] 6.1 Domain: `Session::abort_game` (drawing or paused only), fresh game with the same number, extra pot restored, payments and cards kept, `GameAborted` event
- [x] 6.2 Protocol and application: `AbortGame` host command, `GameAborted` event to everyone with a resync, protocol version bump, TypeScript types regenerated
- [x] 6.3 Web state: `gameAborted` projection and session notice; `abortGame` host action in drawing and paused; `HostCommands.abortGame`
- [x] 6.4 Host game box: danger "Abort game" button with confirmation
- [x] 6.5 Display banner and player notice that stays until closed; messages in English and Spanish
- [x] 6.6 Sandbox scenario: a game aborted while drawing, seen from host, player and display

## 7. Unclaimed complete cards for the host

- [x] 7.1 `claimCandidates` and `hasClaimsToReview` host selectors: cards of the game with the open figure complete with the drawn balls and no waiting claim
- [x] 7.2 Claims banner lists unclaimed cards and offers review without any claim; host tab alert and banner spacing follow it
- [x] 7.3 Review window lists unclaimed cards per figure with the card and a "Claim on their behalf" action; closes once nothing is left to review
- [x] 7.4 Messages in English and Spanish; sandbox scenarios with claimed and unclaimed lines

## 8. Tests (only after human approval of the implementation)

- [x] 8.1 Unit tests for `proposeRows` (wrong column, low confidence, more than five per row, unreadable and blank cells)
- [x] 8.2 Unit tests for the homography and the projected grid lines
- [x] 8.3 Browser test of `GridLocator` and the recognizer on the drawn sample card (corners found, numbers read)
- [x] 8.4 Component tests for `PaperCardForm` with a proposal (fill, highlighting, clearing on edit, nothing sent until Register) and for the scanner fallback when the camera is unavailable
- [x] 8.5 Test for the CSP plugin output
- [x] 8.6 Rust tests for aborting: rejected outside play, fresh game with the same number, payments and cards kept, extra pot restored, discarded line not in results, journal replay; protocol test that everyone gets the event and a fresh view
- [x] 8.7 Web tests: `gameAborted` projection and notice, host abort with confirmation, player notice stays until closed; `claimCandidates` (paid cards only, open figure, excluding waiting claims) and the banner and review with unclaimed cards
- [x] 8.8 Run `cargo test`, `npm test`, `npm run check` and `openspec validate`
