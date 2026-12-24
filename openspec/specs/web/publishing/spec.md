# web/publishing Specification

## Purpose

Defines how the web application is checked and built as a static site that any web server can serve and that can be pointed at any server deployment.

## Requirements

### Requirement: Static build
The web application SHALL build into static files for the base path given when building, the root by default, that any web server can serve, as long as it answers unknown addresses with the main page. Screens SHALL have plain addresses under that path, such as `/host/ABC234`, without a `#`. Opening any screen address directly or reloading it SHALL show that screen.

#### Scenario: Reload on a role screen
- **WHEN** a player reloads the player screen of the site published at `https://example.com/good-bingo/`
- **THEN** the player screen loads again instead of a not found page

#### Scenario: Plain address
- **WHEN** a host opens the game ABC234 on the site published at `https://example.com/good-bingo/`
- **THEN** the address is `https://example.com/good-bingo/host/ABC234`

### Requirement: Card reader served by the site
The site SHALL serve the card recognition engine and its data itself, from the site's own address, and the published site's content security policy SHALL allow that engine to run while still blocking scripts and connections to any other origin. The engine SHALL not be part of the first page load.

#### Scenario: Reading a card on the published site
- **WHEN** the host reads a card on the published site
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

### Requirement: Automatic checks
Every push to the main and develop branches, and every pull request, SHALL check format, lint, tests, types and that the generated protocol types and session transcripts are up to date, for the server and the site.

#### Scenario: Outdated protocol types
- **WHEN** the Rust protocol changed but the TypeScript protocol types were not regenerated
- **THEN** the checks fail
