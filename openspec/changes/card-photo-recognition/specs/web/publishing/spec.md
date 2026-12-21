## ADDED Requirements

### Requirement: Card reader served by the site
The site SHALL serve the card recognition engine and its data itself, from the site's own address, and the published site's content security policy SHALL allow that engine to run while still blocking scripts and connections to any other origin. The engine SHALL not be part of the first page load.

#### Scenario: Reading a card on the published site
- **WHEN** the host reads a card on the site published on GitHub Pages
- **THEN** the engine and its data are loaded from the site's own address and the reading works under the site's content security policy

#### Scenario: Opening the site
- **WHEN** a player opens the published site
- **THEN** the card recognition engine is not downloaded
