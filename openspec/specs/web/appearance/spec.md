# web/appearance Specification

## Purpose

Defines the shared look of the web interface: reusable base components that work on phones, tablets and TVs, the project's own visual style, and the optional use of a licensed asset kit that is never part of the repository.

## Requirements

### Requirement: Base components
Screens SHALL be built from a shared set of base components: button, text field, number field, money field, panel, dialog, status badge, language selector and error message. A screen SHALL NOT restyle these elements on its own.

#### Scenario: Error on any form
- **WHEN** a join and a create form each show a server error
- **THEN** both errors use the same error message component and look the same

### Requirement: Own look without the asset kit
The interface SHALL be complete and usable with its own visual style when the asset kit is not available. That style SHALL use the same color palette as the kit, so both looks are consistent.

#### Scenario: Published site
- **WHEN** the site is built without the asset kit
- **THEN** every screen and component renders with the project's own style and no missing images

### Requirement: Optional asset kit
When the licensed asset kit is present in its local folder at build time, the build SHALL use its symbol sprites wherever a component shows a matching symbol. Kit images with text drawn in them SHALL NOT be used, because the interface is translated. Kit images SHALL be drawn without smoothing, at whole-number scales only. No kit file SHALL be added to the repository.

#### Scenario: Local build with the kit
- **WHEN** the site is built on a machine that has the kit folder
- **THEN** components that show a symbol, such as a button with a ticket icon, use the kit's sprite for it

#### Scenario: Kit buttons with English text
- **WHEN** the kit is present and a button is shown in Spanish
- **THEN** the button keeps the project's own look with its Spanish label, not a kit button image

#### Scenario: Repository contents
- **WHEN** the site is built with the kit
- **THEN** no kit file appears among the files tracked by the repository

### Requirement: Screen sizes
Every screen SHALL be usable on a phone in portrait from 360 px wide, on tablets and on a 1920×1080 TV, without horizontal scrolling.

#### Scenario: Small phone
- **WHEN** the entry screen is opened on a phone 360 px wide
- **THEN** every field and button is visible and usable without horizontal scrolling

#### Scenario: Phone in landscape
- **WHEN** a screen is opened on a phone turned sideways, 640×360 px
- **THEN** it scrolls vertically, nothing needs horizontal scrolling, and a dialog fits within the screen height

#### Scenario: Large screens
- **WHEN** a screen is opened on a 1920×1080 TV or a larger monitor
- **THEN** text and controls are larger than on a laptop, growing with the screen up to twice the base size

#### Scenario: Notches and the on-screen keyboard
- **WHEN** a screen is opened on a phone with a notch or rounded corners, or the on-screen keyboard opens
- **THEN** no content sits under the notch or the corners, and the focused field stays visible above the keyboard

#### Scenario: User text size and zoom
- **WHEN** a person has set a larger text size in the browser or zooms in
- **THEN** the text grows accordingly

### Requirement: Accessible controls
Every control SHALL be reachable and usable with the keyboard, show a visible focus, have an accessible name in the current language, and offer a touch target of at least 44×44 px. Text SHALL have a contrast ratio of at least 4.5:1 against its background.

#### Scenario: Keyboard only
- **WHEN** a person fills the join form using only the keyboard
- **THEN** they can reach every field and the join button, see where the focus is and submit the form
