# web/session-entry Specification

## Purpose

Defines how people get into a session from the web application: creating one as host, joining as player, display or host controller, coming back later on the same device, and landing on the screen of their role.

## Requirements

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

### Requirement: Joining as player
The entry screen SHALL let a person join as player with the game code and either a nickname or a link code. On success, the device SHALL open the player screen.

#### Scenario: Join with a nickname
- **WHEN** a person enters a valid game code and the nickname "Diego"
- **THEN** the device opens the player screen as Diego

#### Scenario: Nickname taken
- **WHEN** the nickname is already used in the session
- **THEN** the person stays on the form and sees a message asking for another nickname

#### Scenario: Join with a link code
- **WHEN** a person enters the game code and the link code the host generated for Carmen
- **THEN** the device opens the player screen as Carmen

### Requirement: Joining as display or host controller
The entry screen SHALL let a device join as display with the game code, or as host controller with the game code and the host code. On success, it SHALL open the screen of that role.

#### Scenario: TV joins
- **WHEN** a device joins as display with a valid game code
- **THEN** it opens the display screen

#### Scenario: Wrong host code
- **WHEN** a device joins as host controller with a wrong host code
- **THEN** it stays on the form and sees the invalid code message

### Requirement: Join links
A link to the site that carries a game code SHALL open the player join form with that code filled in. A link that also carries a link code SHALL join as the linked player directly. A link that carries a game code and a host code SHALL join as host controller directly. If such a link fails, the matching join form SHALL open with the codes filled in and the server's error shown. Link codes and host codes SHALL travel only in the part of the link after `#`, which browsers do not send to the web server. Links in the former format, with `/#/`, SHALL keep working.

#### Scenario: Shared game link
- **WHEN** a person opens a link with the game code ABC234
- **THEN** the player join form shows ABC234 and asks only for the nickname

#### Scenario: Link code in the link
- **WHEN** a person opens a link with a game code and a valid link code
- **THEN** the device joins as that player and opens the player screen

#### Scenario: Host code in the link
- **WHEN** a person opens a link with game code ABC234 and a valid host code
- **THEN** the device joins as host controller and opens the host screen of ABC234

#### Scenario: Outdated host code in the link
- **WHEN** a person opens a link whose host code was regenerated
- **THEN** the host join form opens with the game code filled in and shows the invalid code message

#### Scenario: Secret codes stay in the browser
- **WHEN** a person opens a link that carries a link code
- **THEN** the request to the web server does not include that code

#### Scenario: Link in the former format
- **WHEN** a person opens `/#/join/ABC234`
- **THEN** the player join form shows ABC234 and the address becomes `/join/ABC234`

### Requirement: Code entry
Game, host and link codes SHALL be accepted regardless of letter case and surrounding spaces.

#### Scenario: Lowercase code
- **WHEN** a person types " abc234 " as game code
- **THEN** the join uses ABC234

### Requirement: Stored access
Each device SHALL remember the access it obtained for each session and role, so that reopening the site or the role's address resumes it without joining again. Different roles of the same session on the same device SHALL be kept apart.

#### Scenario: Player reloads
- **WHEN** a player reloads the page
- **THEN** the player screen opens again as the same player without asking for the nickname

#### Scenario: TV and host on one computer
- **WHEN** a computer has the display in one window and the host screen in another for the same session
- **THEN** each window keeps its own role after reloading

#### Scenario: Resume from the entry screen
- **WHEN** a person opens the entry screen on a device with stored access
- **THEN** the screen offers to continue each stored session with its role

### Requirement: Lost access
When the server rejects a stored access as invalid, the device SHALL forget it and return to the entry screen with a message saying that the access is no longer valid.

#### Scenario: Removed player
- **WHEN** a player is removed from the session while the phone is connected
- **THEN** the phone forgets the access and shows the entry screen with that message

#### Scenario: Session expired
- **WHEN** a device returns after the session was deleted
- **THEN** it forgets the access and shows the entry screen with that message

### Requirement: Leaving a device
A role screen SHALL let the person leave the session on that device. Leaving SHALL forget the stored access and return to the entry screen, without changing the session on the server.

#### Scenario: Leaving the display
- **WHEN** a person leaves the session on the TV
- **THEN** the TV shows the entry screen and the session continues

### Requirement: Role screens
Each role SHALL have its own screen address. Opening a role address without stored access for it SHALL show the matching join form with the game code filled in. Each role screen SHALL show the game code, the connection status and the language selector.

#### Scenario: Display address without access
- **WHEN** a person opens the display address of session ABC234 on a new device
- **THEN** the display join form opens with ABC234 filled in

#### Scenario: Connection lost on the display
- **WHEN** the display loses its connection
- **THEN** the display screen shows that it is reconnecting

### Requirement: Codes do not stay in the address
After a device joins with a link that carries a link code or a host code, it SHALL replace that link in the address bar and in the browser history with the role's address, so the code is not kept there.

#### Scenario: Code removed from the address
- **WHEN** a device has joined with a link that carries a host code
- **THEN** the address bar shows the host screen address, and going back in the browser does not return to the link with the code

### Requirement: Currency when creating a session
The create form SHALL let the host choose the session's currency among euro, dollar and pound with one tap, shown by their symbols and announced by name, with euro chosen by default. The price field SHALL show the chosen symbol.

#### Scenario: Creating a game in dollars
- **WHEN** the host taps $ and creates the game
- **THEN** every device shows the game's amounts in dollars

### Requirement: Entry screen fits the screen
The entry screen SHALL show the title, the stored sessions to continue, the mode chooser and the form of the chosen mode without scrolling on phones from 360 by 640, tablets, computers and TVs, in portrait and landscape. To make room it SHALL shrink or hide the drum, keep the language selector in a corner of the title row, show the modes in one row (two by two in landscape), and offer the stored sessions as a single control: one button for one session, or a list to pick from and a continue button for several.

#### Scenario: Small phone
- **WHEN** a 360 by 640 phone with several stored sessions opens the entry screen and chooses to create a session
- **THEN** the title, the stored sessions, the modes and the whole creation form are visible without scrolling

#### Scenario: Phone in landscape
- **WHEN** a 640 by 360 phone in landscape opens the entry screen in any mode
- **THEN** the title, the stored sessions and the modes sit beside the form, and nothing needs scrolling

#### Scenario: Several stored sessions
- **WHEN** a device has stored access to three sessions
- **THEN** the entry screen shows one list with the three sessions and a continue button that resumes the selected one

### Requirement: Rounding when creating a session
The session creation form SHALL offer the rounding option, checked by default, with a hint that prizes are rounded down to 5 cents and the rest goes to the next game's extra pot.

#### Scenario: Default rounding
- **WHEN** a host creates a session without touching the option
- **THEN** the session rounds prizes

### Requirement: Author and source code
The entry screen SHALL show, discreetly and without causing any scrolling, who created the app, linked to their GitHub profile, and a link to its source code. Both SHALL open in a new tab.

#### Scenario: Looking for the source code
- **WHEN** a person opens the entry screen and follows the source code link
- **THEN** the project's repository opens in a new tab and the entry screen stays as it was
