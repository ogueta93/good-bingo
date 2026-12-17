# web/appearance Specification

## Purpose

Defines the look of the web interface, built around the licensed pixel-art asset kit: kit pieces for buttons, HUD panels, the drum, balls and the payout panel at a whole-number pixel scale, with the same HUD style drawn in CSS when the kit is absent. It also defines the reusable base components shared by every screen, which work on phones, tablets and TVs. The kit is never part of the repository.

## Requirements

### Requirement: Base components
Screens SHALL be built from a shared set of base components: button, text field, number field, money field, panel, dialog, status badge, language selector, error message, kit frame, HUD counter, money icon, drum and payout panel. A screen SHALL NOT restyle these elements on its own.

#### Scenario: Error on any form
- **WHEN** a join and a create form each show a server error
- **THEN** both errors use the same error message component and look the same

#### Scenario: Same counter everywhere
- **WHEN** the host screen shows the balls drawn and the cards in play
- **THEN** both use the same HUD counter component and look the same

### Requirement: Look built around the asset kit
When the asset kit is available, every screen SHALL use the kit's pixel-art style:
- panels, the tab bar and dialogs are framed like the kit's panels;
- buttons are the kit's buttons;
- balls are the kit's balls;
- money amounts carry a kit coin or chip;
- counters are kit HUD panels.

#### Scenario: Button states
- **WHEN** a person points at, presses, or cannot use a kit button
- **THEN** the button shows the kit's hover, pressed or disabled drawing for that button

### Requirement: Kit pieces on each screen
When the asset kit is available, the entry screen SHALL show the kit's drum. The host screen SHALL show the last ball as a kit ball and the prizes on the kit's payout panel. The player screen SHALL show the last ball as a kit ball, the marks on the player's cards with the kit's pick marker, owed amounts with the kit coin and the prizes on the kit's payout panel.

#### Scenario: Entry screen with the kit
- **WHEN** someone opens the site built with the kit
- **THEN** the entry screen shows the kit's drum and the role choices and forms in kit frames and kit buttons

#### Scenario: Host screen with the kit
- **WHEN** the host draws a ball on a site built with the kit
- **THEN** the last ball is a kit ball, the draw button is the kit's draw button with a translated label, and the pool and prizes are shown on the kit's payout panel with the translated labels and amounts

#### Scenario: Player screen with the kit
- **WHEN** a player marks a number on a site built with the kit
- **THEN** the mark is the kit's pick marker over the number, and the last ball is a kit ball

#### Scenario: Large drum spins
- **WHEN** the host draws a ball on a tablet or larger screen built with the kit
- **THEN** the large drum spins with the kit's drum animation until the ball is out, unless the person prefers reduced motion

### Requirement: Look without the kit
When the asset kit is not available, every screen SHALL keep the same layout and the same HUD style, drawn without images:
- framed panels with a pixel outline;
- buttons in the same colors and shapes as the kit's buttons;
- balls drawn with CSS;
- the same palette and the same pixel font.

Kit illustrations without a drawn equivalent, such as the drum, SHALL be left out without leaving empty gaps. No screen SHALL show a missing image.

#### Scenario: Published site
- **WHEN** the site is built without the asset kit
- **THEN** every screen renders in the HUD style, with framed panels, colored buttons and CSS balls, and no missing image

#### Scenario: Same layout
- **WHEN** the host screen is opened on two builds, one with the kit and one without it
- **THEN** both show the same controls in the same places and the same texts

### Requirement: Pixel font
Titles, buttons, ball numbers, counters and amounts SHALL use a bundled pixel font that supports Spanish and English text, including accented letters, ñ, ¿, ¡ and the euro sign. Body text, hints and form fields SHALL use a readable non-pixel font. The pixel font SHALL be bundled with the site, not loaded from a third-party service.

#### Scenario: Spanish title
- **WHEN** the host screen shows "Partida nº 2 · Elección de cartones"
- **THEN** the title is drawn in the pixel font with every accented letter in the same font

#### Scenario: Long hint
- **WHEN** a screen shows a hint of several lines
- **THEN** the hint uses the readable font

### Requirement: Kit animations
When the kit is available, a newly drawn ball SHALL appear with the kit's ball-roll animation, and the drum SHALL spin with the kit's drum animation while a ball is being drawn. When a person has asked their system to reduce motion, the interface SHALL show the final state without animating.

#### Scenario: New ball
- **WHEN** a ball is drawn on a site built with the kit
- **THEN** it rolls in with the kit's animation before settling as the last ball

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion sees a ball drawn
- **THEN** the new ball appears at once without animation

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
Every control SHALL be reachable and usable with the keyboard, show a visible focus, have an accessible name in the current language, and offer a touch target of at least 44×44 px. Numbers on a bingo card are the one exception: a 9-column card must fit a 360 px phone, so each number SHALL offer at least 36 px wide and 44 px tall, with no gap that a tap could miss between neighbours. Text SHALL have a contrast ratio of at least 4.5:1 against its background.

#### Scenario: Keyboard only
- **WHEN** a person fills the join form using only the keyboard
- **THEN** they can reach every field and the join button, see where the focus is and submit the form

#### Scenario: Marking on a small phone
- **WHEN** a player marks numbers on a card on a phone 360 px wide
- **THEN** every number of the card is at least 36×44 px and the card needs no horizontal scrolling

#### Scenario: Card numbers by keyboard
- **WHEN** a player moves through a card with the keyboard
- **THEN** each number is reachable, shows the focus, and is announced with its value and whether it is marked
