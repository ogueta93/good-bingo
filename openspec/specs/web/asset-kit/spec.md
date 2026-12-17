# web/asset-kit Specification

## Purpose

Defines how the web build uses the licensed lottery-keno asset kit: finding it locally, deriving pieces without baked text from it, drawing its images pixel-exact, and keeping every kit file and derivative out of the repository and the public build.

## Requirements

### Requirement: Local kit only
The build SHALL use the asset kit only when its folder exists locally at the repository root, and SHALL ignore it when the build is told to. The automated public build SHALL NOT have the kit and SHALL NOT download it from anywhere.

#### Scenario: Machine with the kit
- **WHEN** the site is built on a machine that has the kit folder
- **THEN** the built site contains the kit pieces its screens use

#### Scenario: Kit turned off
- **WHEN** the site is built with the kit turned off on a machine that has the kit folder
- **THEN** the built site contains no kit file and no derived piece

### Requirement: Pieces without baked text
For every kit piece that has text drawn into it, the build SHALL derive a version of the piece without that text, keeping every other pixel of its drawing and its colors. The area under the text SHALL be filled so that it matches the surface the text was drawn on. Screens SHALL use only the derived versions of these pieces, never the originals.

#### Scenario: Draw button in Spanish
- **WHEN** the kit is present and the host sees the draw button in Spanish
- **THEN** the button shows the kit's green button drawing with "Sacar bola" written by the app, and no "DRAW" text anywhere

#### Scenario: Drum sign
- **WHEN** the kit is present and the drum is shown
- **THEN** its red sign is blank or carries the app's own text, never "LOTTO"

#### Scenario: Payout table
- **WHEN** the kit is present and the payout panel is shown
- **THEN** its sign and its table rows carry the app's translated labels and amounts, not the kit's "PAYS", "HIT", "WIN" or numbers

### Requirement: Derived pieces stay local
Derived pieces are modified kit assets. They SHALL be generated from the local kit at build time into a folder that is ignored by git, and SHALL NOT be committed, published by the automated build or uploaded anywhere. The repository SHALL contain only the code and the text-area coordinates used to derive them.

#### Scenario: Repository contents
- **WHEN** the site has been built with the kit
- **THEN** neither kit files nor derived pieces appear among the files tracked by git

#### Scenario: Kit updated
- **WHEN** a kit file changes on disk
- **THEN** the next build derives its textless version again from the changed file

### Requirement: Pixel-exact drawing
Kit images SHALL be drawn without smoothing, at whole-number multiples of their native size. Pieces that must grow with their content, such as buttons and panels, SHALL keep their corners and edges at a whole-number scale and stretch only along their plain middle.

#### Scenario: Long translated label
- **WHEN** a kit button carries the label "Empezar el sorteo", which is longer than the kit's English word
- **THEN** the button grows wider, its corners and outline stay pixel-exact, and the whole label is visible

#### Scenario: Larger screens
- **WHEN** a screen moves from a phone to a 1920×1080 TV
- **THEN** kit pieces are drawn at a larger whole-number scale, never at a fractional one
