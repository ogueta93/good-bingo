## MODIFIED Requirements

### Requirement: Registering a paper card
While card selection is open, the host SHALL be able to register a paper card for a player by typing its 15 numbers, five per row, in any order within the row, or by scanning the card to fill them in and then correcting them. The host controller SHALL place each number in its column and show a preview of the card. A card that someone else holds SHALL be rejected with the translated message.

#### Scenario: Card typed row by row
- **WHEN** the host types 3 25 41 60 88, 7 12 33 54 72 and 19 28 47 66 90 for Carmen
- **THEN** the card preview shows each number in its column and the card is registered for Carmen

#### Scenario: Card scanned and corrected
- **WHEN** the host scans Carmen's card, corrects the one highlighted number and taps Register
- **THEN** the card is registered for Carmen with the corrected numbers
