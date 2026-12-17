## MODIFIED Requirements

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
