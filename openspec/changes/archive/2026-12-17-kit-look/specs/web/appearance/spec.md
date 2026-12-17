## MODIFIED Requirements

### Requirement: Base components
Screens SHALL be built from a shared set of base components: button, text field, number field, money field, panel, dialog, status badge, language selector, error message, kit frame, HUD counter, money icon, drum and payout panel. A screen SHALL NOT restyle these elements on its own.

#### Scenario: Error on any form
- **WHEN** a join and a create form each show a server error
- **THEN** both errors use the same error message component and look the same

#### Scenario: Same counter everywhere
- **WHEN** the host screen shows the balls drawn and the cards in play
- **THEN** both use the same HUD counter component and look the same

## ADDED Requirements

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
When the asset kit is available, the entry screen SHALL show the kit's drum. The host screen SHALL show the last ball as a kit ball and the prizes on the kit's payout panel.

#### Scenario: Entry screen with the kit
- **WHEN** someone opens the site built with the kit
- **THEN** the entry screen shows the kit's drum and the role choices and forms in kit frames and kit buttons

#### Scenario: Host screen with the kit
- **WHEN** the host draws a ball on a site built with the kit
- **THEN** the last ball is a kit ball, the draw button is the kit's draw button with a translated label, and the pool and prizes are shown on the kit's payout panel with the translated labels and amounts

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

## REMOVED Requirements

### Requirement: Own look without the asset kit
**Reason**: The look is now designed around the asset kit. Working without the kit is covered by "Look without the kit", which keeps the kit's HUD style instead of a separate own style.
**Migration**: Builds without the kit keep working; their look moves to the CSS version of the kit HUD.

### Requirement: Optional asset kit
**Reason**: The kit is no longer a sprinkle of symbols on top of an own style, and the rule against kit images with text is replaced by textless derived pieces. Use of the kit is now covered by "Look built around the asset kit" and by the `web/asset-kit` capability.
**Migration**: Local builds with the kit now use many more of its pieces. Builds without it are unaffected. Kit files and derived pieces stay out of the repository, as before.
