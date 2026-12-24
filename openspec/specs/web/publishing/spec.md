# web/publishing Specification

## Purpose

Defines how the web application is checked, built as a static site and published to GitHub Pages, so it can be served without the game server and pointed at any server deployment.

## Requirements

### Requirement: Static build
The web application SHALL build into static files for the base path given when building, the root by default, that work on GitHub Pages, including a project path, with no server-side routing. Screens SHALL have plain addresses under that path, such as `/host/ABC234`, without a `#`. Opening any screen address directly or reloading it SHALL show that screen.

#### Scenario: Reload on a role screen
- **WHEN** a player reloads the player screen of the site published at `https://<user>.github.io/good-bingo/`
- **THEN** the player screen loads again instead of a not found page

#### Scenario: Plain address
- **WHEN** a host opens the game ABC234 on the site published at `https://<user>.github.io/good-bingo/`
- **THEN** the address is `https://<user>.github.io/good-bingo/host/ABC234`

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

### Requirement: Card reader served by the site
The site SHALL serve the card recognition engine and its data itself, from the site's own address, and the published site's content security policy SHALL allow that engine to run while still blocking scripts and connections to any other origin. The engine SHALL not be part of the first page load.

#### Scenario: Reading a card on the published site
- **WHEN** the host reads a card on the site published on GitHub Pages
- **THEN** the engine and its data are loaded from the site's own address and the reading works under the site's content security policy

#### Scenario: Opening the site
- **WHEN** a player opens the published site
- **THEN** the card recognition engine is not downloaded

### Requirement: Secure server address
The site SHALL NOT build for an unencrypted `http://` server that is not the same machine, unless insecure use is explicitly allowed for a private network, so a published site always reaches its server encrypted.

#### Scenario: Insecure server address
- **WHEN** the site is built with the server address `http://bingo.example.com`
- **THEN** the build fails with a message explaining that HTTPS is needed

#### Scenario: Local build
- **WHEN** the site is built with no server address configured
- **THEN** it builds for the server on the same machine
