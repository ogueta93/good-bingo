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
- money amounts carry a kit coin or chip;
- counters are kit HUD panels.

On screens 1440 px wide or more, frames, buttons and counters SHALL use a finer pixel scale than the drum.

#### Scenario: Button states
- **WHEN** a person points at, presses, or cannot use a kit button
- **THEN** the button shows the kit's hover, pressed or disabled drawing for that button

#### Scenario: Finer frames on a TV
- **WHEN** the display screen is shown on a 1920×1080 TV
- **THEN** the panel frames are drawn with smaller pixels than the drum, and the drum and the ball keep their large size

### Requirement: Kit pieces on each screen
When the asset kit is available:
- the host and player screens SHALL show the prizes on the kit's payout panel;
- the player screen SHALL show the marks on the player's cards with the kit's pick marker, and owed amounts with the kit coin;
- the display screen SHALL show the marks on winning cards with the kit's pick marker and the prizes on the kit's payout panel.

#### Scenario: Entry screen with the kit
- **WHEN** someone opens the site built with the kit
- **THEN** the entry screen shows the role choices and forms in kit frames and kit buttons

#### Scenario: Host screen with the kit
- **WHEN** the host draws a ball on a site built with the kit
- **THEN** the draw button is the kit's draw button with a translated label, and the pool and prizes are shown on the kit's payout panel with the translated labels and amounts

#### Scenario: Player screen with the kit
- **WHEN** a player marks a number on a site built with the kit
- **THEN** the mark is the kit's pick marker over the number

#### Scenario: Display screen with the kit
- **WHEN** the host draws a ball while a TV shows a display built with the kit
- **THEN** the TV shows the prizes on the kit's payout panel

#### Scenario: Large drum spins
- **WHEN** the host draws a ball on a tablet or larger screen
- **THEN** the large drum turns until the ball is out, unless the person prefers reduced motion

### Requirement: Look without the kit
When the asset kit is not available, every screen SHALL keep the same layout and the same HUD style, drawn without images:
- framed panels with a pixel outline;
- buttons in the same colors and shapes as the kit's buttons;
- the same balls, drum, palette and pixel font.

Kit illustrations without a drawn equivalent SHALL be left out without leaving empty gaps. No screen SHALL show a missing image.

#### Scenario: Published site
- **WHEN** the site is built without the asset kit
- **THEN** every screen renders in the HUD style, with framed panels, colored buttons and the site's own balls, and no missing image

#### Scenario: Same layout
- **WHEN** the host screen is opened on two builds, one with the kit and one without it
- **THEN** both show the same controls in the same places and the same texts

### Requirement: Pixel font
Titles, buttons, counters and amounts SHALL use a bundled pixel font that supports Spanish and English text, including accented letters, ñ, ¿, ¡ and the euro sign. Numbers on balls, the board and cards SHALL use the pixel digits. Body text, hints and form fields SHALL use a readable non-pixel font. The pixel font SHALL be bundled with the site, not loaded from a third-party service.

#### Scenario: Spanish title
- **WHEN** the host screen shows "Partida nº 2 · Elección de cartones"
- **THEN** the title is drawn in the pixel font with every accented letter in the same font

#### Scenario: Long hint
- **WHEN** a screen shows a hint of several lines
- **THEN** the hint uses the readable font

### Requirement: Kit animations
When a page opens with a ball already drawn, that ball SHALL roll in next to the drum. A newly drawn ball SHALL come out of the drum as described in "Drawing drum". When a person has asked their system to reduce motion, the interface SHALL show the final state without animating.

#### Scenario: New ball
- **WHEN** the display opens while ball 12 is the last ball
- **THEN** ball 12 rolls in next to the drum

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

### Requirement: Game balls
Drawn balls SHALL be the site's own pixel-style balls, not taken from the asset kit, and SHALL look the same with and without the kit. Each ball SHALL be drawn as a vector so it stays sharp at any size, with its color set by the decade of its number. The number SHALL sit centered on the ball's white face, drawn with pixel digits; a one-digit number SHALL be drawn larger than a two-digit one so both fit the face.

#### Scenario: Two-digit ball on a TV
- **WHEN** ball 62 is drawn while a TV shows the display
- **THEN** the large ball is sharp, the number 62 sits centered inside the white face, and its color matches the other balls of the sixties

#### Scenario: Same ball without the kit
- **WHEN** ball 7 is drawn on a site built without the kit
- **THEN** the ball looks the same as on a site built with the kit, with the 7 drawn larger than a two-digit number

### Requirement: Pixel numbers
Numbers on balls, on the board and on cards SHALL be drawn with the site's own pixel digits on whole-pixel steps, so that every digit is sharp at every size. Screen readers SHALL still read each number.

#### Scenario: Board on a phone
- **WHEN** the board is shown on a phone 360 px wide
- **THEN** every number is sharp and fits its cell

### Requirement: Number board
The board of drawn numbers SHALL be the site's own casino-style pixel board, drawn as a vector, with or without the kit. It SHALL have a cabinet with a "BINGO" sign and a ring of bulbs that light in a chasing sequence. Each number not drawn yet SHALL sit in a dark, sunken socket; each drawn number SHALL be a shaded ball in its decade's color. The last ball SHALL pop in and carry a blinking halo.

#### Scenario: Ball lit on the board
- **WHEN** ball 43 is drawn
- **THEN** the 43 on the board turns from a dark socket into a red ball, pops in and blinks with a halo, and the previous last ball keeps its color without a halo

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion watches the board
- **THEN** the bulbs stay still and the last ball shows its halo without popping or blinking

### Requirement: Drawing drum
Every screen that shows a drum SHALL show the site's own pixel-style drum, not taken from the asset kit, drawn as a vector so it stays sharp at any size, with or without the kit. It SHALL have a glass globe with balls inside, a crank, a stand, a base with a "BINGO" sign and lights, and an exit tube with a tray. Its colors SHALL be settable as a whole.

#### Scenario: Drum without the kit
- **WHEN** someone opens the entry screen on a site built without the kit
- **THEN** the entry screen shows the site's own drum

### Requirement: Drum animation
When a ball is drawn, the globe, the balls inside and the crank SHALL turn for about a second. The drawn ball SHALL then drop out through the tube as a small ball and roll along the tray, and the large ball SHALL grow from the end of the tray. While the host waits for a ball, the drum SHALL keep turning.

#### Scenario: Ball drawn on the display
- **WHEN** the host draws ball 37 while a TV shows the display
- **THEN** the drum turns with its balls moving inside, a small purple ball drops out and rolls along the tray, and the large 37 grows next to the drum

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion sees a ball drawn
- **THEN** the drum stays still and the new ball appears at once
