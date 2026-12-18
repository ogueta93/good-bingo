# web/publishing Specification

## Purpose

Defines how the web application is checked, built as a static site and published to GitHub Pages, so it can be served without the game server and pointed at any server deployment.

## Requirements

### Requirement: Static build
The web application SHALL build into static files that work when served from any path, including a GitHub Pages project path, with no server-side routing. Opening any screen address directly or reloading it SHALL show that screen.

#### Scenario: Reload on a role screen
- **WHEN** a player reloads the player screen of the site published at `https://<user>.github.io/good-bingo/`
- **THEN** the player screen loads again instead of a not found page

### Requirement: Publishing to GitHub Pages
Every push to the main branch SHALL check the web application (type checks and protocol types up to date), build it with the configured server address and publish it to GitHub Pages. A failed check SHALL stop the publication.

#### Scenario: Push to main
- **WHEN** a change is merged into main
- **THEN** the site is checked, built and published to GitHub Pages

#### Scenario: Outdated protocol types
- **WHEN** the Rust protocol changed but the TypeScript protocol types were not regenerated
- **THEN** the check fails and nothing is published

### Requirement: Server address for the published site
The published site's server address SHALL come from a repository setting, not from the source code. When the setting is missing, the publication SHALL fail with a clear message instead of publishing a site that cannot reach any server.

#### Scenario: Missing setting
- **WHEN** the workflow runs without the server address setting
- **THEN** the publication fails with a message naming the missing setting

### Requirement: Published site without the asset kit
The automated publication SHALL build the site from the repository alone, with the project's own art, and SHALL NOT download any third-party art. The published site SHALL look the same as a local build.

#### Scenario: Automated build
- **WHEN** the workflow builds the site
- **THEN** the published site uses the project's own look

#### Scenario: Same look as a local build
- **WHEN** the same commit is built locally on a machine that still has the kit folder and by the workflow
- **THEN** both sites show the same pieces, colors and layout
