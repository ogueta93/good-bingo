# Proposal

## Why

Every address of the site carries a `/#/` (`https://…/#/host/HQF8XQ`), which looks odd when shared or shown on the TV. It was there because GitHub Pages cannot route addresses, but Pages does serve a custom not-found page, which is enough.

## What Changes

- Screens get plain addresses: `/host/HQF8XQ?tab=game`, `/display/HQF8XQ`, `/play/HQF8XQ`, `/join/HQF8XQ`.
- Only secret codes stay after a `#`, for example `/join/HQF8XQ#link=ABCD2345`, because browsers never send that part to the web server.
- Old addresses with `/#/` keep working and are shown in the new form.
- The build writes a `404.html` identical to `index.html`, so GitHub Pages opens any address, and is made for one base path, `/` by default. The publication workflow takes it from GitHub Pages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/publishing`: addresses of the published site and its base path.
- `web/session-entry`: secret codes in join links and old links.

## Impact

- Web: router, card reader address, Vite configuration, new `VITE_BASE_PATH`; publication workflow; README.
- GitHub Pages answers a direct visit to a screen with status 404 although the screen works.
