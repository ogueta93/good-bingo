## ADDED Requirements

### Requirement: Host game box on short screens
On short landscape screens, the host's game box SHALL show the drum or board view and the controls block side by side, sized so that the draw, pause or resume, automatic drawing and abort controls are visible without scrolling. In portrait, the view SHALL not leave large empty areas above and below the drum, and the draw ball button SHALL stay above the bottom tab bar. During card selection, the bar with the start drawing and settings buttons SHALL stop being fixed on short landscape screens, so it never covers the payments list or the prize strip.

#### Scenario: Drawing on a phone held sideways
- **WHEN** the host follows the draw on a 740×360 phone in landscape
- **THEN** the drum and the controls sit side by side and draw ball is visible without scrolling

#### Scenario: Drawing on a portrait phone
- **WHEN** the host follows the draw on a 360×740 phone
- **THEN** draw ball sits right below the drum and above the tab bar

#### Scenario: Card selection on a phone held sideways
- **WHEN** the host marks payments on an 844×390 phone in landscape
- **THEN** the start drawing bar scrolls with the page and does not cover the payments list
