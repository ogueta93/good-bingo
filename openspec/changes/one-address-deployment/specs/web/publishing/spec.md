## ADDED Requirements

### Requirement: Automatic checks
Every push to the main and develop branches, and every pull request, SHALL check format, lint, tests, types and that the generated protocol types and session transcripts are up to date, for the server and the site.

#### Scenario: Outdated protocol types
- **WHEN** the Rust protocol changed but the TypeScript protocol types were not regenerated
- **THEN** the checks fail

## REMOVED Requirements

### Requirement: Publishing to GitHub Pages
**Reason**: The site is served from the same address as the server.
**Migration**: Any static hosting can still serve the built files.

### Requirement: Server address for the published site
**Reason**: There is no automated publication.
**Migration**: The address is given when building.

### Requirement: Site built from the repository alone
**Reason**: There is no automated publication. "Same look in every build" covers the build.
**Migration**: None.
