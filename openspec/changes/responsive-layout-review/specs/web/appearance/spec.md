## ADDED Requirements

### Requirement: Short landscape screens
On screens in landscape no taller than about 32rem, such as phones held sideways, every role screen SHALL save height for its content:
- the top bar SHALL be a single slim row whose actions show only their icons, keeping their accessible names;
- the section tabs SHALL move from the bottom bar to a slim rail on the side, with icons and short labels that never break inside a word;
- panel titles and the prize strip SHALL each take a single short row.

Floating claim bars and notices SHALL not cover the cards or the controls the person needs to answer them.

#### Scenario: Player on a phone held sideways
- **WHEN** a player follows the draw on a 740×360 phone in landscape
- **THEN** the top bar is one slim row, the tabs sit in a rail on the side, and the first card is visible without scrolling

#### Scenario: Host on a phone held sideways
- **WHEN** the host draws balls on an 844×390 phone in landscape
- **THEN** the draw ball button is visible without scrolling

### Requirement: Dialogs on short landscape screens
On short landscape screens, dialogs SHALL use the width of the screen: forms and reviews with two parts SHALL show them side by side, the dialog SHALL grow up to almost the full width when its content needs it, and its title and actions SHALL be compact enough that the content keeps at least half of the screen height. This applies at least to the host's settings, claim review and paper card form, and to the player's leave and rest dialogs.

#### Scenario: Claim review on a phone held sideways
- **WHEN** the host reviews a line claim on a 740×360 phone in landscape
- **THEN** the list of claims and the card being reviewed sit side by side and the discard and resolve actions are visible

#### Scenario: Paper card form on a phone held sideways
- **WHEN** the host types a paper card on a 915×412 phone in landscape
- **THEN** the number rows and the card preview sit side by side

### Requirement: Comfortable sizes on every screen
On every screen size, controls, labels and counters SHALL keep a readable size, never smaller than the small text size nor larger than needed. Labels SHALL not break inside a word, and a 360 px wide phone SHALL never need horizontal scrolling, including during the draw with several cards. A top bar SHALL stay on one row on phones by showing long actions, such as leaving the device, as icon buttons.

#### Scenario: Cards toolbar on a small phone
- **WHEN** a player with three cards follows the draw on a 360×740 phone
- **THEN** the order button and the three view options fit on the cards heading without horizontal scrolling

#### Scenario: Host tabs on a phone
- **WHEN** the host opens the game on a 360×740 phone
- **THEN** the bottom tab labels such as "Jugadores" and "Resultados" stay whole

#### Scenario: Host top bar on a phone
- **WHEN** the host opens the game on a 360×740 phone
- **THEN** the game code, the connection state, the language, fullscreen and leave fit in one row
