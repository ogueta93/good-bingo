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
