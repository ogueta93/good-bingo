## MODIFIED Requirements

### Requirement: Creating a session
The entry screen SHALL let a person create a session by entering the card price in euros, the line percentage, the Game Master's percentage and the number of series. The Game Master's percentage SHALL start at 0% and the line at 20%; bingo SHALL take the rest of the pool, shown under the fields while the person types. The number of series SHALL start at 17, which makes 102 cards, and its hint SHALL say how many cards each series has and how many cards the chosen number of series makes in total, updated while the person types. On success, the device SHALL become a host controller of the new session and open the host screen.

#### Scenario: Host creates a session
- **WHEN** a person creates a session with price 1.00 €, line 20%, Game Master 10% and 10 series
- **THEN** the session is created with bingo 70%
- **AND** the device opens the host screen of the new session

#### Scenario: More than 100 cards by default
- **WHEN** a person opens the form to create a session
- **THEN** the number of series is 17 and the hint says each series has 6 cards, 102 in total

#### Scenario: Total while typing
- **WHEN** the person changes the number of series to 8
- **THEN** the hint says 48 cards in total

#### Scenario: Invalid distribution
- **WHEN** a person enters line 40% and Game Master 70%
- **THEN** the session is not created and a message explains that the line and the Game Master add up to more than 100

#### Scenario: Game Master takes nothing by default
- **WHEN** a person opens the form to create a session
- **THEN** the line is 20%, the Game Master 0%, and the form says bingo takes the rest: 80%

## ADDED Requirements

### Requirement: Currency when creating a session
The create form SHALL let the host choose the session's currency among euro, dollar and pound with one tap, shown by their symbols and announced by name, with euro chosen by default. The price field SHALL show the chosen symbol.

#### Scenario: Creating a game in dollars
- **WHEN** the host taps $ and creates the game
- **THEN** every device shows the game's amounts in dollars

### Requirement: Entry screen fits the screen
The entry screen SHALL show the title, the stored sessions to continue, the mode chooser and the form of the chosen mode without scrolling on phones, tablets, computers and TVs, in portrait and landscape. To make room it SHALL shrink or hide the drum, keep the language selector in a corner of the title row, show the modes in one row (two by two in landscape), and offer the stored sessions as a single control: one button for one session, or a list to pick from and a continue button for several.

#### Scenario: Small phone
- **WHEN** a 360 by 640 phone with several stored sessions opens the entry screen and chooses to create a session
- **THEN** the title, the stored sessions, the modes and the whole creation form are visible without scrolling

#### Scenario: Phone in landscape
- **WHEN** a phone in landscape opens the entry screen
- **THEN** the title, the stored sessions and the modes sit beside the form, and nothing needs scrolling

#### Scenario: Several stored sessions
- **WHEN** a device has stored access to three sessions
- **THEN** the entry screen shows one list with the three sessions and a continue button that resumes the selected one

### Requirement: Rounding when creating a session
The session creation form SHALL offer the rounding option, checked by default, with a hint that prizes are rounded down to 5 cents and the rest goes to the next game's extra pot.

#### Scenario: Default rounding
- **WHEN** a host creates a session without touching the option
- **THEN** the session rounds prizes
