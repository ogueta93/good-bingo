# Design

## Decisions

- **History API without a library.** The router already hides addresses behind `parseRoute` and `formatRoute`; only they and the router change.
- **Secrets in the fragment.** Link and host codes would otherwise reach the logs of whoever serves the site. The public game code does travel in the path.
- **`404.html` for GitHub Pages.** The usual alternative, a redirect script, adds a visible jump and more code.
- **Absolute base path.** Relative asset addresses break under `/host/…`, so the build needs to know where it is served from.

## Risks / Trade-offs

- The same build can no longer be moved to another path; it has to be built again.
- A server other than Pages must answer unknown addresses with `index.html`.
