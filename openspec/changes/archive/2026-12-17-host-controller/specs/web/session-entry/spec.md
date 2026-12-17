## MODIFIED Requirements

### Requirement: Join links
A link to the site that carries a game code SHALL open the player join form with that code filled in. A link that also carries a link code SHALL join as the linked player directly. A link that carries a game code and a host code SHALL join as host controller directly. If such a link fails, the matching join form SHALL open with the codes filled in and the server's error shown.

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

## ADDED Requirements

### Requirement: Codes do not stay in the address
After a device joins with a link that carries a link code or a host code, it SHALL replace that link in the address bar and in the browser history with the role's address, so the code is not kept there.

#### Scenario: Code removed from the address
- **WHEN** a device has joined with a link that carries a host code
- **THEN** the address bar shows the host screen address, and going back in the browser does not return to the link with the code
