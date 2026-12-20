## MODIFIED Requirements

### Requirement: Language selection
The language selector SHALL offer an automatic option next to every language, and the automatic option SHALL be the default. With the automatic option the device SHALL use English when the browser prefers English over Spanish, and Spanish otherwise, following the browser if its preference changes. When the person picks a language, the device SHALL use it until they pick another one or the automatic option again. Each screen SHALL offer a language selector, and the choice SHALL be remembered on the device and applied without leaving the session.

#### Scenario: First visit from an English browser
- **WHEN** a device whose browser prefers English opens the site for the first time
- **THEN** the interface is in English and the selector shows the automatic option

#### Scenario: Browser in another language
- **WHEN** a device whose browser prefers French opens the site for the first time
- **THEN** the interface is in Spanish

#### Scenario: Automatic follows the browser
- **WHEN** a device on the automatic option changes its browser preference from Spanish to English and reloads the site
- **THEN** the interface is in English

#### Scenario: Switching during a game
- **WHEN** a player switches to English during a game
- **THEN** the interface changes to English, the player stays connected and the choice is kept after reloading

## ADDED Requirements

### Requirement: Game Master name
The interface SHALL call the person who runs the session "Game Master" in every language, never "host" or "anfitrión": the role, its controller, its code and its share of the pot.

#### Scenario: Spanish entry screen
- **WHEN** a device in Spanish opens the entry screen
- **THEN** the mode chooser offers "Mando del Game Master"

#### Scenario: Share of the pot
- **WHEN** the results show what the person running the session keeps
- **THEN** the line reads "Para el Game Master" in Spanish and "Game Master's share" in English
