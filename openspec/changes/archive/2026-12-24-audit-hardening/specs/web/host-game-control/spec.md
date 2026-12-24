## ADDED Requirements

### Requirement: Settings open with current values
The settings dialog SHALL show the session's current values every time it opens, including changes made from another host controller, and SHALL NOT keep edits the host did not save.

#### Scenario: Two host controllers
- **WHEN** one host controller changes the price to 2.00 and another then opens the settings
- **THEN** the second one shows 2.00
