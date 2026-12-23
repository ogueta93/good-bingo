# web/fullscreen Specification

## Purpose

Defines how any role screen lets the person put the app in fullscreen and take it out again, where the browser allows it.

## Requirements

### Requirement: Fullscreen toggle
Every role screen (host, player and display) SHALL offer in its top bar an icon-only button that puts the app in fullscreen and, while in fullscreen, takes it out. The button SHALL show an enter icon outside fullscreen and a leave icon inside, with an accessible name that says what it will do, in the chosen language. It SHALL follow the real state of the page, so leaving fullscreen with the browser's own gesture or the Escape key updates the button. Where the browser cannot put the page in fullscreen, such as Safari on iPhone, the button SHALL not be shown. A refused request SHALL leave the screen as it was, without an error message.

#### Scenario: Entering fullscreen on a phone
- **WHEN** a player on an Android phone taps the fullscreen button in the top bar
- **THEN** the game fills the whole screen without the browser bars and the button now offers to leave fullscreen

#### Scenario: Leaving with the browser
- **WHEN** the display is in fullscreen and someone presses Escape
- **THEN** the page leaves fullscreen and the button offers to enter it again

#### Scenario: Browser without fullscreen
- **WHEN** a player opens the game in Safari on an iPhone
- **THEN** no fullscreen button is shown and the top bar keeps its other actions

#### Scenario: Language
- **WHEN** the language is Spanish
- **THEN** the button is announced as "Pantalla completa" or "Salir de pantalla completa"
