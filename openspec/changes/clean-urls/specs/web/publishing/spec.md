## MODIFIED Requirements

### Requirement: Static build
The web application SHALL build into static files for the base path given when building, the root by default, that work on GitHub Pages, including a project path, with no server-side routing. Screens SHALL have plain addresses under that path, such as `/host/ABC234`, without a `#`. Opening any screen address directly or reloading it SHALL show that screen.

#### Scenario: Reload on a role screen
- **WHEN** a player reloads the player screen of the site published at `https://<user>.github.io/good-bingo/`
- **THEN** the player screen loads again instead of a not found page

#### Scenario: Plain address
- **WHEN** a host opens the game ABC234 on the site published at `https://<user>.github.io/good-bingo/`
- **THEN** the address is `https://<user>.github.io/good-bingo/host/ABC234`
