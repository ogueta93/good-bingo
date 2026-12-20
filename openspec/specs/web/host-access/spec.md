# web/host-access Specification

## Purpose

Defines how a host shares control of a session with other phones or tablets through the private host code, and how the host takes that access back by regenerating the code.

## Requirements

### Requirement: Inviting players and the display
The access section SHALL show the game code with two QR codes: one that opens the player join form for the session and one that opens the display join for it. These QR codes SHALL carry only the game code, never a host code or a link code.

#### Scenario: Players arriving
- **WHEN** a guest scans the players QR on the host's tablet
- **THEN** their phone opens the player join form with the game code filled in

### Requirement: Sharing host access
The host controller SHALL show the session's host code as text and as a QR code that opens the site and joins as host controller of the session. The code and its QR SHALL be hidden until the host asks to see them, and SHALL NOT appear on the display or on player devices.

#### Scenario: Second phone for the host
- **WHEN** the host shows the host QR and scans it with a tablet
- **THEN** the tablet opens the host controller of the same session

#### Scenario: Hidden by default
- **WHEN** the host opens the access section
- **THEN** the host code is hidden until the host chooses to show it

### Requirement: Regenerating the host code
The host SHALL be able to regenerate the host code after confirming it. The confirmation SHALL say that every other host controller will be disconnected. After regenerating, the device SHALL keep its access and show the new code.

#### Scenario: Leaked code
- **WHEN** the host confirms regenerating the host code
- **THEN** the old code stops working, other host controllers return to the entry screen saying their access is no longer valid, and this device shows the new code

### Requirement: Sharing access links
Every access QR code shown on the host controller, the players' invitation, the display's invitation, the host access and each player's link code, SHALL come with buttons to send its link with a short message saying what it opens:
- a share button that opens the device's own share menu, offered only where the browser has one, such as Android, iOS, macOS and Windows;
- a WhatsApp button and a Telegram button that open the app, or its web version on computers without it, with the message and the link ready to send, on every system;
- a copy button that copies the link, also on sites served without HTTPS, and confirms it was copied.

Each button SHALL have its own colour. The display SHALL not show them, since nobody taps the TV.

#### Scenario: Inviting from an Android phone
- **WHEN** the host taps the share button under the players' QR on an Android phone
- **THEN** the phone's share menu opens with the invitation message and the join link

#### Scenario: Linux computer without a share menu
- **WHEN** the host opens the access tab on a Linux computer
- **THEN** only the WhatsApp, Telegram and copy buttons are shown, and WhatsApp opens WhatsApp Web with the message ready

#### Scenario: Copying the link
- **WHEN** the host taps copy link under the display's QR
- **THEN** the link is on the clipboard and the button says it was copied

### Requirement: QR codes hidden until asked for
Every host box that shows QR codes SHALL keep them hidden behind a cyan "Show…" button and offer a "Hide" button while they are shown: the invitation codes for players and the display, the Game Master code and a player's link code. A link code just generated SHALL be shown at once. The display's own invitation QR stays always visible.

#### Scenario: Hiding the invitation codes
- **WHEN** the host shows the invitation codes and then taps "Hide"
- **THEN** the QR codes disappear and the "Show invitation codes" button comes back
