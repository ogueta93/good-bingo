# web/localization Specification

## Purpose

Defines the languages of the web interface, how the language of each device is chosen, and how amounts and server errors are presented in that language.

## Requirements

### Requirement: Interface languages
Every text of the web interface SHALL be available in Spanish and English. No screen SHALL show untranslated text or message keys.

#### Scenario: English interface
- **WHEN** a device uses English
- **THEN** every label, button and message on its screens is in English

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

### Requirement: Per-device language
Each device SHALL choose its own language independently of the other devices of the session.

#### Scenario: Mixed table
- **WHEN** the TV shows Spanish and one player chooses English
- **THEN** only that player's device changes language

### Requirement: Error messages
Every error code the server can return, plus the connection error, SHALL be shown as a translated message that explains the problem to the person. The raw code SHALL NOT be shown as the message.

#### Scenario: Card held by someone else
- **WHEN** a reservation is rejected with the card unavailable error on a Spanish device
- **THEN** the person sees a Spanish message saying that the card is no longer available

### Requirement: Money and numbers
Amounts in euros and percentages SHALL be formatted following the device's language.

#### Scenario: Price in Spanish
- **WHEN** a card price of 150 cents is shown on a Spanish device
- **THEN** it reads "1,50 €"

#### Scenario: Price in English
- **WHEN** the same price is shown on an English device
- **THEN** it reads "€1.50"

### Requirement: Game Master name
The interface SHALL call the person who runs the session "Game Master" in every language, never "host" or "anfitrión": the role, its controller, its code and its share of the pot.

#### Scenario: Spanish entry screen
- **WHEN** a device in Spanish opens the entry screen
- **THEN** the mode chooser offers "Mando del Game Master"

#### Scenario: Share of the pot
- **WHEN** the results show what the person running the session keeps
- **THEN** the line reads "Para el Game Master" in Spanish and "Game Master's share" in English
