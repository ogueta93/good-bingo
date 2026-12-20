## ADDED Requirements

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
